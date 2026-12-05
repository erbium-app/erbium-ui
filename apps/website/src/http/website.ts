import { chatParamsFromRequestBody } from "@tanstack/ai";
import { reconstructChat } from "@tanstack/ai-persistence";
import * as Effect from "effect/Effect";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";
import * as HttpApiError from "effect/http-api/HttpApiError";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";

import { persistence } from "@/chat/persistence.server";
import { cancelRun, readRun, rejoinRun, startRun } from "@/chat/runs.server";
import {
  createChat,
  findChat,
  listChats,
  touchChat,
} from "@/chat/store.server";
import { titleChat } from "@/chat/titles.server";

import { WebsiteApi } from "./api";

// Only a request that already reached a handler converts, so a failure here is a defect.
const toWeb = (request: HttpServerRequest.HttpServerRequest) =>
  Effect.orDie(HttpServerRequest.toWeb(request));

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
        const prompt = payload.prompt.trim();
        const chat = createChat(prompt);

        // The chat opens at once under its first line; the summary renames it when it arrives.
        yield* Effect.forkDetach(titleChat(chat.id, prompt));

        // The agent starts on the first prompt here, so the chat page opens on a run under way.
        yield* startRun({
          messages: [
            {
              id: crypto.randomUUID(),
              parts: [{ content: prompt, type: "text" }],
              role: "user",
            },
          ],
          runId: crypto.randomUUID(),
          threadId: chat.id,
        });

        return { id: chat.id };
      })
    )
    .handle("find", ({ params }) => chatById(params.id))
);

type ChatParams = Awaited<ReturnType<typeof chatParamsFromRequestBody>>;

/*
 * `useChat` sends a prompt: start a run on it and stream the run back. A dropped connection sends
 * the same request again with the last offset it read, and reads on from there.
 */
const run = Effect.fn("run")(function* run(
  params: ChatParams,
  request: HttpServerRequest.HttpServerRequest
) {
  const rejoined = rejoinRun(yield* toWeb(request));

  if (rejoined !== undefined) {
    return HttpServerResponse.fromWeb(rejoined);
  }

  touchChat(yield* chatById(params.threadId));
  yield* startRun(params);

  return HttpServerResponse.fromWeb(readRun(params.runId));
});

/*
 * Where `useChat({ persistence: true })` loads a chat: the saved transcript, any run still going
 * and any approval it waits on. The page then joins a run still going through the same URL.
 * Only chats in the store load; check the owner here once chats belong to someone.
 */
const load = Effect.fn("load")(function* load(
  request: HttpServerRequest.HttpServerRequest
) {
  const web = yield* toWeb(request);
  const rejoined = rejoinRun(web);

  if (rejoined !== undefined) {
    return HttpServerResponse.fromWeb(rejoined);
  }

  const chat = yield* Effect.promise(
    async () =>
      await reconstructChat(persistence, web, {
        authorize: (threadId) => findChat(threadId) !== undefined,
      })
  );

  return HttpServerResponse.fromWeb(chat);
});

const agent = HttpApiBuilder.group(WebsiteApi, "agent", (handlers) =>
  handlers
    .handle("run", ({ payload, request }) =>
      // TanStack AI reads the AG-UI `RunAgentInput` that `useChat` sends; anything else is a 400.
      Effect.tryPromise({
        catch: () => new HttpApiError.BadRequest(),
        try: async () => await chatParamsFromRequestBody(payload),
      }).pipe(Effect.flatMap((params) => run(params, request)))
    )
    .handleRaw("load", ({ request }) => load(request))
    .handle("cancel", ({ payload }) => cancelRun(payload.runId))
);

export const websiteApi = HttpApiBuilder.layer(WebsiteApi).pipe(
  Layer.provide([chats, agent]),
  Layer.provide(HttpServer.layerServices)
);
