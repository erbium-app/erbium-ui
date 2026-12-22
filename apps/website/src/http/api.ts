import * as HttpApi from "effect/http-api/HttpApi";
import * as HttpApiEndpoint from "effect/http-api/HttpApiEndpoint";
import * as HttpApiError from "effect/http-api/HttpApiError";
import * as HttpApiGroup from "effect/http-api/HttpApiGroup";
import * as HttpApiSchema from "effect/http-api/HttpApiSchema";
import * as Schema from "effect/Schema";

import { Chat, Steer } from "@/chat/schema";

/** The chat list the sidebar shows. A chat joins it with its first run. */
const chats = HttpApiGroup.make("chats").add(
  HttpApiEndpoint.get("list", "/api/chats", {
    success: Schema.Array(Chat),
  }),
  HttpApiEndpoint.get("find", "/api/chats/:id", {
    error: HttpApiError.NotFound,
    params: { id: Schema.String },
    success: Chat,
  })
);

/*
 * The endpoints `useChat` talks to. TanStack AI owns their wire format, so their bodies are its
 * own: an AG-UI `RunAgentInput` in, the run's Server-Sent Events out, and the saved thread as JSON.
 */
const agent = HttpApiGroup.make("agent").add(
  HttpApiEndpoint.post("run", "/api/chat", {
    error: [HttpApiError.BadRequest, HttpApiError.NotFound],
    payload: Schema.Unknown,
    success: HttpApiSchema.StreamUint8Array({
      contentType: "text/event-stream",
    }),
  }),
  // A chat's saved thread by `threadId`, or a replay of a run's log by `runId` and `offset`.
  HttpApiEndpoint.get("load", "/api/chat", {
    query: {
      offset: Schema.optional(Schema.String),
      runId: Schema.optional(Schema.String),
      threadId: Schema.optional(Schema.String),
    },
    success: Schema.Unknown,
  }),
  // What `stop()` sends. Nothing else ends a run early: a reload or a dropped connection doesn't.
  HttpApiEndpoint.post("cancel", "/api/chat/cancel", {
    payload: Schema.Struct({ runId: Schema.String, threadId: Schema.String }),
    success: HttpApiSchema.NoContent,
  }),
  // Answers once the running reply has taken the prompt in, or `false` when it ended first.
  HttpApiEndpoint.post("steer", "/api/chat/steer", {
    payload: Steer,
    success: Schema.Boolean,
  })
);

/** The website's server. Every other request is a page, for TanStack Start. */
export class WebsiteApi extends HttpApi.make("website").add(chats, agent) {}
