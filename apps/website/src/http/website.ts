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
 * A chat begins with its first run, under the id the page gave it, in the workspace whose slug
 * the page forwards. It is listed at once, untitled, and its title is generated beside the run.
 */
const WorkspaceForwardedProps = Schema.Struct({ workspaceSlug: Schema.String });

const openChat = Effect.fn("openChat")(function* openChat({
  forwardedProps,
  messages,
  threadId,
}: ChatParams) {
  const forwarded = Schema.is(WorkspaceForwardedProps)(forwardedProps)
    ? forwardedProps
    : undefined;

  const workspace =
    forwarded === undefined
      ? undefined
      : findWorkspace(forwarded.workspaceSlug);

  if (workspace === undefined) {
    yield* Effect.fail(new HttpApiError.BadRequest());
  } else {
    const chat = findChat(threadId);

    if (chat === undefined) {
      const first = messages.findLast((message) => message.role === "user");
      const prompt = first === undefined ? "" : textOf(first).trim();

      if (!isChatId(threadId) || prompt === "") {
        yield* Effect.fail(new HttpApiError.BadRequest());
      }

      createChat(threadId, workspace.id);
      yield* startTitle(threadId, prompt);
    } else {
      if (chat.workspaceId !== workspace.id) {
        yield* Effect.fail(new HttpApiError.BadRequest());
      }

      touchChat(chat);
    }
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
  Layer.provide([account, workspaces, chats, agent]),
  Layer.provide(HttpServer.layerServices)
);
