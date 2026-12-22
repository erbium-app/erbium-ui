import { chatParamsFromRequestBody } from "@tanstack/ai";
import { reconstructChat } from "@tanstack/ai-persistence";
import * as Effect from "effect/Effect";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";
import * as HttpApiError from "effect/http-api/HttpApiError";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";

import { persistence } from "@/chat/persistence.server";
import { cancelRun, readRun, rejoinRun, startRun } from "@/chat/runs.server";
import { steerRun } from "@/chat/steering.server";
import {
  createChat,
  findChat,
  listChats,
  touchChat,
} from "@/chat/store.server";
import { startTitle } from "@/chat/titles.server";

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
    .handle("find", ({ params }) => chatById(params.id))
);

type ChatParams = Awaited<ReturnType<typeof chatParamsFromRequestBody>>;

const isChatId = Schema.is(Schema.String.check(Schema.isUUID()));

const textOf = (message: ChatParams["messages"][number]) => {
  if ("parts" in message) {
    return message.parts
      .flatMap((part) => (part.type === "text" ? [part.content] : []))
      .join("");
  }

  return Schema.is(Schema.String)(message.content) ? message.content : "";
};

/*
 * A chat begins with its first run, under the id the page gave it. It is listed at once,
 * untitled, and its title is generated beside the run.
 */
const openChat = Effect.fn("openChat")(function* openChat({
  messages,
  threadId,
}: ChatParams) {
  const chat = findChat(threadId);

  if (chat === undefined) {
    const first = messages.findLast((message) => message.role === "user");
    const prompt = first === undefined ? "" : textOf(first).trim();

    if (!isChatId(threadId) || prompt === "") {
      yield* Effect.fail(new HttpApiError.BadRequest());
    }

    createChat(threadId);
    yield* startTitle(threadId, prompt);
  } else {
    touchChat(chat);
  }
});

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

  yield* openChat(params);
  yield* startRun(params);

  return HttpServerResponse.fromWeb(readRun(params.runId));
});

/*
 * Where `useChat({ persistence: true })` loads a chat: the saved transcript, any run still going
 * and any approval it waits on. The page then joins a run still going through the same URL.
 * An id no chat has yet loads empty, as a new draft does; check the owner here
 * once chats belong to someone.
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
        authorize: () => true,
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
    .handle("steer", ({ payload }) => steerRun(payload))
);

export const websiteApi = HttpApiBuilder.layer(WebsiteApi).pipe(
  Layer.provide([chats, agent]),
  Layer.provide(HttpServer.layerServices)
);
