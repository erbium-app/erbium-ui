import * as HttpApi from "effect/http-api/HttpApi";
import * as HttpApiEndpoint from "effect/http-api/HttpApiEndpoint";
import * as HttpApiError from "effect/http-api/HttpApiError";
import * as HttpApiGroup from "effect/http-api/HttpApiGroup";
import * as HttpApiSchema from "effect/http-api/HttpApiSchema";
import * as Schema from "effect/Schema";

import { Chat, RunRequest, Steer } from "@/chat/schema";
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
 * The endpoints the chat client talks to: an OpenCode prompt in (`RunRequest`), the session state
 * it starts from out, the run's OpenCode events as Server-Sent Events, and the saved thread as JSON.
 */
const agent = HttpApiGroup.make("agent").add(
  HttpApiEndpoint.post("run", "/api/chat", {
    error: [HttpApiError.BadRequest, HttpApiError.NotFound],
    payload: RunRequest,
    success: Schema.Unknown,
  }),
  // A chat's saved transcript by `threadId`, or a run's events from `offset` by `runId`.
  HttpApiEndpoint.get("load", "/api/chat", {
    query: {
      offset: Schema.optional(Schema.String),
      runId: Schema.optional(Schema.String),
      threadId: Schema.optional(Schema.String),
    },
    success: Schema.Unknown,
  }),
  // What Stop sends: interrupts the turn. A dropped connection does not.
  HttpApiEndpoint.post("cancel", "/api/chat/cancel", {
    payload: Schema.Struct({ runId: Schema.String, threadId: Schema.String }),
    success: HttpApiSchema.NoContent,
  }),
  // Answers once the running turn has taken the prompt in, or `false` when it ended first.
  HttpApiEndpoint.post("steer", "/api/chat/steer", {
    error: HttpApiError.BadRequest,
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
