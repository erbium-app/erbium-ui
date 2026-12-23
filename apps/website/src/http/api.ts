import * as HttpApi from "effect/http-api/HttpApi";
import * as HttpApiEndpoint from "effect/http-api/HttpApiEndpoint";
import * as HttpApiError from "effect/http-api/HttpApiError";
import * as HttpApiGroup from "effect/http-api/HttpApiGroup";
import * as HttpApiSchema from "effect/http-api/HttpApiSchema";
import * as Schema from "effect/Schema";

import { Chat, Steer } from "@/chat/schema";
import {
  AccountSchema,
  CreateWorkspace,
  InviteMember,
  UpdateMemberRole,
  UpdateProfile,
  UpdateWorkspace,
  UserSchema,
  WorkspaceMemberSchema,
  WorkspaceWithOrganizationSchema,
} from "@/workspaces/schema";

/** The session user and the organizations and workspaces the sidebar lists. */
const account = HttpApiGroup.make("account").add(
  HttpApiEndpoint.get("me", "/api/account", {
    success: AccountSchema,
  }),
  HttpApiEndpoint.patch("updateProfile", "/api/account", {
    error: HttpApiError.BadRequest,
    payload: UpdateProfile,
    success: UserSchema,
  })
);

/** Workspaces and their members, modelled after Better Auth's organizations. */
const workspaces = HttpApiGroup.make("workspaces").add(
  HttpApiEndpoint.get("find", "/api/workspaces/:slug", {
    error: HttpApiError.NotFound,
    params: { slug: Schema.String },
    success: WorkspaceWithOrganizationSchema,
  }),
  HttpApiEndpoint.post("create", "/api/workspaces", {
    error: HttpApiError.BadRequest,
    payload: CreateWorkspace,
    success: WorkspaceWithOrganizationSchema,
  }),
  HttpApiEndpoint.patch("update", "/api/workspaces/:slug", {
    error: [HttpApiError.BadRequest, HttpApiError.NotFound],
    params: { slug: Schema.String },
    payload: UpdateWorkspace,
    success: WorkspaceWithOrganizationSchema,
  }),
  HttpApiEndpoint.get("members", "/api/workspaces/:slug/members", {
    error: HttpApiError.NotFound,
    params: { slug: Schema.String },
    success: Schema.Array(WorkspaceMemberSchema),
  }),
  HttpApiEndpoint.post("invite", "/api/workspaces/:slug/members", {
    error: [HttpApiError.BadRequest, HttpApiError.NotFound],
    params: { slug: Schema.String },
    payload: InviteMember,
    success: WorkspaceMemberSchema,
  }),
  HttpApiEndpoint.patch(
    "updateMember",
    "/api/workspaces/:slug/members/:memberId",
    {
      error: [HttpApiError.BadRequest, HttpApiError.NotFound],
      params: { memberId: Schema.String, slug: Schema.String },
      payload: UpdateMemberRole,
      success: WorkspaceMemberSchema,
    }
  )
);

/** The chat list the sidebar shows. A chat belongs to one workspace. */
const chats = HttpApiGroup.make("chats").add(
  HttpApiEndpoint.get("list", "/api/workspaces/:workspaceSlug/chats", {
    error: HttpApiError.NotFound,
    params: { workspaceSlug: Schema.String },
    success: Schema.Array(Chat),
  }),
  HttpApiEndpoint.get("find", "/api/workspaces/:workspaceSlug/chats/:id", {
    error: HttpApiError.NotFound,
    params: { id: Schema.String, workspaceSlug: Schema.String },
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
export class WebsiteApi extends HttpApi.make("website").add(
  account,
  workspaces,
  chats,
  agent
) {}
