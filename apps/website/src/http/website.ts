import {
  chatParamsFromRequestBody,
  toServerSentEventsStream,
} from "@tanstack/ai";
import * as AI from "@tanstack/ai-effect";
import { reconstructChat, withPersistence } from "@tanstack/ai-persistence";
import * as Effect from "effect/Effect";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";
import * as HttpApiError from "effect/http-api/HttpApiError";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";

import {
  agentModel,
  listFiles,
  readFile,
  WorkspaceLive,
} from "@/chat/agent.server";
import { persistence } from "@/chat/persistence.server";
import {
  createChat,
  findChat,
  listChats,
  touchChat,
} from "@/chat/store.server";

import { WebsiteApi } from "./api";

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
      Effect.sync(() => ({ id: createChat(payload.prompt.trim()).id }))
    )
    .handle("find", ({ params }) => chatById(params.id))
);

/*
 * Runs the agent on a chat and streams the run to `useChat`. `AI.chat` is an Effect stream whose
 * tools need the `Workspace`, which the API provides to each request. TanStack AI encodes the
 * events, so the stream goes through its SSE encoder. A reader who stops closes the response,
 * which interrupts the stream and aborts the model request. `withPersistence` saves the
 * transcript as the run starts, as the reply streams and when it finishes.
 */
const run = Effect.fn("run")(function* run(
  params: Awaited<ReturnType<typeof chatParamsFromRequestBody>>
) {
  touchChat(yield* chatById(params.threadId));

  const events = yield* Stream.toAsyncIterableEffect(
    AI.chat({
      adapter: agentModel(),
      messages: params.messages,
      // Snapshots keep a reply's text as it streams, so one the reader stops is still saved.
      middleware: [withPersistence(persistence, { snapshotStreaming: true })],
      // Answers to a paused run's approvals, so it carries on.
      resume: params.resume,
      runId: params.runId,
      threadId: params.threadId,
      tools: [listFiles, readFile],
    })
  );

  return Stream.fromReadableStream({
    evaluate: () => toServerSentEventsStream(events),
    onError: (error) => error,
  });
});

/*
 * Where `useChat({ persistence: true })` loads a chat: the saved transcript, any run still going
 * and any approval it waits on. Only chats in the store load; check the owner here once chats
 * belong to someone.
 */
const load = Effect.fn("load")(function* load(
  request: HttpServerRequest.HttpServerRequest
) {
  // Only a request that already reached this handler converts, so a failure here is a defect.
  const web = yield* Effect.orDie(HttpServerRequest.toWeb(request));

  const response = yield* Effect.promise(
    async () =>
      await reconstructChat(persistence, web, {
        authorize: (threadId) => findChat(threadId) !== undefined,
      })
  );

  return HttpServerResponse.fromWeb(response);
});

const agent = HttpApiBuilder.group(WebsiteApi, "agent", (handlers) =>
  handlers
    .handle("run", ({ payload }) =>
      // TanStack AI reads the AG-UI `RunAgentInput` that `useChat` sends; anything else is a 400.
      Effect.tryPromise({
        catch: () => new HttpApiError.BadRequest(),
        try: async () => await chatParamsFromRequestBody(payload),
      }).pipe(Effect.flatMap(run))
    )
    .handleRaw("load", ({ request }) => load(request))
);

export const websiteApi = HttpApiBuilder.layer(WebsiteApi).pipe(
  Layer.provide([chats, agent]),
  // The agent's tools read files through the `Workspace` while they handle a request.
  HttpRouter.provideRequest(WorkspaceLive),
  Layer.provide(HttpServer.layerServices)
);
