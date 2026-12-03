import {
  chatParamsFromRequestBody,
  resumeServerSentEventsResponse,
  toServerSentEventsResponse,
} from "@tanstack/ai";
import type { StreamChunk } from "@tanstack/ai";
import * as AI from "@tanstack/ai-effect";
import { reconstructChat, withPersistence } from "@tanstack/ai-persistence";
import * as Effect from "effect/Effect";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";
import * as HttpApiError from "effect/http-api/HttpApiError";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";

import { agentModel, listFiles, readFile } from "@/chat/agent.server";
import { Delivery, DeliveryLive } from "@/chat/delivery.server";
import type { Durable } from "@/chat/delivery.server";
import { persistence } from "@/chat/persistence.server";
import { cancelRun, endRun, startRun } from "@/chat/runs.server";
import {
  createChat,
  findChat,
  listChats,
  touchChat,
} from "@/chat/store.server";
import { titleChat } from "@/chat/titles.server";
import { WorkspaceLive } from "@/chat/workspace.server";

import { WebsiteApi } from "./api";

// Only a request that already reached a handler converts, so a failure here is a defect.
const toWeb = (request: HttpServerRequest.HttpServerRequest) =>
  Effect.orDie(HttpServerRequest.toWeb(request));

// What a reconnect hands the encoder: the log answers it, so the model never runs.
const emptyRun: AsyncIterable<StreamChunk> = Stream.toAsyncIterable(
  Stream.empty
);

const chatById = (id: string) =>
  Effect.suspend(() => {
    const chat = findChat(id);

    return chat === undefined
      ? Effect.fail(new HttpApiError.NotFound())
      : Effect.succeed(chat);
  });

const chats = HttpApiBuilder.group(WebsiteApi, "chats", (handlers) =>
  handlers
    .handle("list", () => Effect.sync(listChats))
    .handle("start", ({ payload }) =>
      Effect.gen(function* start() {
        const chat = createChat(payload.prompt.trim());

        // The chat opens at once under its first line; the summary renames it when it arrives.
        yield* Effect.forkDetach(titleChat(chat.id, payload.prompt));

        return { id: chat.id };
      })
    )
    .handle("find", ({ params }) => chatById(params.id))
);

/*
 * Runs the agent on a chat and streams the run to `useChat`. `AI.chat` is an Effect stream; its
 * tools read a `Workspace` that opens with the run and closes when the run ends. TanStack AI
 * encodes the events and logs them to Durable Streams (`Delivery`), so a reader who reloads or
 * loses the connection rejoins the run where they left it. The run outlives its
 * request: only Stop ends it early, through `cancel`. `withPersistence` saves the transcript as
 * the run starts, as the reply streams and when it finishes.
 */
const run = Effect.fn("run")(function* run(
  params: Awaited<ReturnType<typeof chatParamsFromRequestBody>>,
  request: HttpServerRequest.HttpServerRequest,
  durable: Durable
) {
  const chat = yield* chatById(params.threadId);
  const durability = durable(yield* toWeb(request));

  // A reconnect sends the same request again, and replays the log instead of running the model.
  if (durability.resumeFrom() !== null) {
    return HttpServerResponse.fromWeb(
      toServerSentEventsResponse(emptyRun, {
        durability: { adapter: durability },
      })
    );
  }

  touchChat(chat);

  const abortController = yield* startRun(params.runId);

  const events = yield* Stream.toAsyncIterableEffect(
    AI.chat({
      adapter: agentModel(),
      messages: params.messages,
      // No streaming snapshots: a reload rejoins the run from its log, which would repeat them.
      middleware: [withPersistence(persistence)],
      // Answers to a paused run's approvals, so it carries on.
      resume: params.resume,
      runId: params.runId,
      threadId: params.threadId,
      tools: [listFiles, readFile],
    }).pipe(
      Stream.provide(WorkspaceLive),
      Stream.ensuring(endRun(params.runId))
    )
  );

  return HttpServerResponse.fromWeb(
    toServerSentEventsResponse(events, {
      abortController,
      durability: { adapter: durability },
    })
  );
});

/*
 * Where `useChat({ persistence: true })` loads a chat: the saved transcript, any run still going
 * and any approval it waits on. A request with an offset reads a run's log instead, from where the
 * reader left it. Only chats in the store load; check the owner here once chats belong to someone.
 */
const load = Effect.fn("load")(function* load(
  request: HttpServerRequest.HttpServerRequest,
  durable: Durable
) {
  const web = yield* toWeb(request);

  // A log belongs to a run: a request that names none loads the chat instead.
  const durability = new URL(web.url).searchParams.has("runId")
    ? durable(web)
    : undefined;

  if (durability !== undefined && durability.resumeFrom() !== null) {
    return HttpServerResponse.fromWeb(
      resumeServerSentEventsResponse({ adapter: durability })
    );
  }

  const response = yield* Effect.promise(
    async () =>
      await reconstructChat(persistence, web, {
        authorize: (threadId) => findChat(threadId) !== undefined,
      })
  );

  return HttpServerResponse.fromWeb(response);
});

const agent = HttpApiBuilder.group(WebsiteApi, "agent", (handlers) =>
  Effect.gen(function* agentHandlers() {
    const { adapter } = yield* Delivery;

    return handlers
      .handle("run", ({ payload, request }) =>
        // TanStack AI reads the AG-UI `RunAgentInput` that `useChat` sends; anything else is a 400.
        Effect.tryPromise({
          catch: () => new HttpApiError.BadRequest(),
          try: async () => await chatParamsFromRequestBody(payload),
        }).pipe(Effect.flatMap((params) => run(params, request, adapter)))
      )
      .handleRaw("load", ({ request }) => load(request, adapter))
      .handle("cancel", ({ payload }) => cancelRun(payload.runId));
  })
);

export const websiteApi = HttpApiBuilder.layer(WebsiteApi).pipe(
  Layer.provide([chats, agent]),
  Layer.provide([DeliveryLive, HttpServer.layerServices])
);
