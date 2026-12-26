import * as Effect from "effect/Effect";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";
import * as HttpApiError from "effect/http-api/HttpApiError";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";

import {
  cancelRun,
  followRun,
  hydrateChat,
  startRun,
  steerRun,
} from "@/chat/runs.server";
import { RunRequest, Steer } from "@/chat/schema";
import {
  createChat,
  findChat,
  listChats,
  touchChat,
} from "@/chat/store.server";
import { followTitle, startTitle } from "@/chat/titles.server";
import {
  createWorkspace,
  findWorkspace,
  findWorkspaceWithOrganization,
  inviteWorkspaceMember,
  listWorkspaceMembers,
  readAccount,
  updateProfile,
  updateWorkspace,
  updateWorkspaceMemberRole,
} from "@/workspaces/store.server";

import { WebsiteApi } from "./api";

// Only a request that already reached a handler converts, so a failure here is a defect.
const toWeb = (request: HttpServerRequest.HttpServerRequest) =>
  Effect.orDie(HttpServerRequest.toWeb(request));

const found = <A>(value: A | undefined) =>
  Effect.suspend(() =>
    value === undefined
      ? Effect.fail(new HttpApiError.NotFound())
      : Effect.succeed(value)
  );

const workspaceBySlug = (slug: string) => found(findWorkspace(slug));

const chats = HttpApiBuilder.group(WebsiteApi, "chats", (handlers) =>
  handlers
    .handle("list", ({ params }) =>
      Effect.flatMap(workspaceBySlug(params.workspaceSlug), (workspace) =>
        Effect.sync(() => listChats(workspace.id))
      )
    )
    .handle("find", ({ params }) =>
      Effect.flatMap(workspaceBySlug(params.workspaceSlug), (workspace) => {
        const chat = findChat(params.id);

        return chat === undefined || chat.workspaceId !== workspace.id
          ? Effect.fail(new HttpApiError.NotFound())
          : Effect.succeed(chat);
      })
    )
);

const account = HttpApiBuilder.group(WebsiteApi, "account", (handlers) =>
  handlers
    .handle("me", () => Effect.sync(readAccount))
    .handle("updateProfile", ({ payload }) => {
      const result = updateProfile(payload);

      return "user" in result
        ? Effect.succeed(result.user)
        : Effect.fail(new HttpApiError.BadRequest());
    })
);

const workspaces = HttpApiBuilder.group(WebsiteApi, "workspaces", (handlers) =>
  handlers
    .handle("find", ({ params }) =>
      found(findWorkspaceWithOrganization(params.slug))
    )
    .handle("create", ({ payload }) => {
      const workspace = createWorkspace(payload.name, payload.organizationId);

      return workspace === undefined
        ? Effect.fail(new HttpApiError.BadRequest())
        : Effect.succeed(workspace);
    })
    .handle("update", ({ params, payload }) => {
      const result = updateWorkspace(params.slug, payload);

      if ("workspace" in result) {
        return Effect.succeed(result.workspace);
      }

      return Effect.fail(
        result.reason === "not-found"
          ? new HttpApiError.NotFound()
          : new HttpApiError.BadRequest()
      );
    })
    .handle("members", ({ params }) => found(listWorkspaceMembers(params.slug)))
    .handle("invite", ({ params, payload }) => {
      const result = inviteWorkspaceMember(
        params.slug,
        payload.email,
        payload.role
      );

      if ("member" in result) {
        return Effect.succeed(result.member);
      }

      return Effect.fail(
        result.reason === "not-found"
          ? new HttpApiError.NotFound()
          : new HttpApiError.BadRequest()
      );
    })
    .handle("updateMember", ({ params, payload }) => {
      const result = updateWorkspaceMemberRole(
        params.slug,
        params.memberId,
        payload.role
      );

      if ("member" in result) {
        return Effect.succeed(result.member);
      }

      return Effect.fail(
        result.reason === "not-found"
          ? new HttpApiError.NotFound()
          : new HttpApiError.BadRequest()
      );
    })
);

const decodeRun = Schema.decodeUnknownEffect(RunRequest);
const decodeSteer = Schema.decodeUnknownEffect(Steer);

const sse = (stream: ReadableStream<Uint8Array>) =>
  HttpServerResponse.fromWeb(
    new Response(stream, {
      headers: {
        "cache-control": "no-store",
        "content-type": "text/event-stream",
        "x-accel-buffering": "no",
      },
    })
  );

const offsetOf = (value: string | null) => {
  const parsed = value === null ? 0 : Number(value);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

/*
 * Starts an OpenCode prompt in the chat's scripted session. A chat begins with its first prompt,
 * in the workspace whose slug the page sends, and its first reply starts a title of its own.
 */
// oxlint-disable-next-line anti-slop/no-unknown-parameters -- the HTTP payload is decoded by RunRequest below.
const run = Effect.fn("run")(function* run(payload: unknown) {
  const input = yield* decodeRun(payload).pipe(
    Effect.mapError(() => new HttpApiError.BadRequest())
  );

  const workspace = yield* workspaceBySlug(input.workspaceSlug);
  const chat = findChat(input.threadId);

  if (chat === undefined) {
    createChat(input.threadId, workspace.id);
    yield* startTitle(input.threadId, input.prompt.text);
  } else {
    if (chat.workspaceId !== workspace.id) {
      return yield* Effect.fail(new HttpApiError.BadRequest());
    }

    touchChat(chat);
  }

  const started = startRun({
    id: input.id,
    prompt: input.prompt,
    runId: input.runId,
    threadId: input.threadId,
  });

  if (started === null) {
    return yield* Effect.fail(new HttpApiError.BadRequest());
  }

  return started;
});

/*
 * Where a page loads a chat's transcript and any run still going, or follows a run (or its chat's
 * title) from an offset. Events are OpenCode v2 events; replaying them gives the same view.
 */
const load = Effect.fn("load")(function* load(
  request: HttpServerRequest.HttpServerRequest
) {
  const web = yield* toWeb(request);
  const url = new URL(web.url);
  const runId = url.searchParams.get("runId");
  const lastEventId = web.headers.get("last-event-id");
  const after = offsetOf(lastEventId ?? url.searchParams.get("offset"));

  if (runId !== null) {
    const stream = runId.startsWith("title-")
      ? followTitle(runId, after)
      : followRun(runId, after);

    return stream === null
      ? HttpServerResponse.empty({ status: 404 })
      : sse(stream);
  }

  const threadId = url.searchParams.get("threadId");

  if (threadId === null) {
    return HttpServerResponse.empty({ status: 400 });
  }

  return yield* HttpServerResponse.json(hydrateChat(threadId), {
    headers: { "cache-control": "no-store" },
  }).pipe(Effect.orDie);
});

const agent = HttpApiBuilder.group(WebsiteApi, "agent", (handlers) =>
  handlers
    .handle("run", ({ payload }) => run(payload))
    .handleRaw("load", ({ request }) => load(request))
    .handle("cancel", ({ payload }) =>
      Effect.sync(() => {
        cancelRun(payload.threadId, payload.runId);
      })
    )
    .handle("steer", ({ payload }) =>
      Effect.gen(function* steer() {
        const prompt = yield* decodeSteer(payload).pipe(
          Effect.mapError(() => new HttpApiError.BadRequest())
        );

        return yield* Effect.promise(async () => await steerRun(prompt));
      })
    )
);

export const websiteApi = HttpApiBuilder.layer(WebsiteApi).pipe(
  Layer.provide([account, workspaces, chats, agent]),
  Layer.provide(HttpServer.layerServices)
);
