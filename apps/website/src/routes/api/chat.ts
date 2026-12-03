import {
  chatParamsFromRequest,
  toServerSentEventsResponse,
} from "@tanstack/ai";
import * as AI from "@tanstack/ai-effect";
import { reconstructChat, withPersistence } from "@tanstack/ai-persistence";
import { createFileRoute } from "@tanstack/react-router";
import { Stream } from "effect";

import {
  agentModel,
  listFiles,
  readFile,
  WorkspaceLive,
} from "@/chat/agent.server";
import { persistence } from "@/chat/persistence.server";
import { findChat, touchChat } from "@/chat/store.server";

/*
 * Runs the agent on a chat and streams the run to `useChat` as Server-Sent Events. `AI.chat`
 * returns an Effect stream: the model's tools are Effects, and `Stream.provide` gives them the
 * workspace. `withPersistence` saves the transcript as the run starts, as the reply streams and
 * when the run finishes. Closing the request stops the stream, which aborts the model request.
 *
 * `GET` is where `useChat({ persistence: true })` loads a chat: it answers with the saved
 * transcript, any run still going and any approval it waits on.
 */
export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      // Only chats in the store load. Add an owner check here once chats belong to someone.
      GET: async ({ request }) =>
        await reconstructChat(persistence, request, {
          authorize: (threadId) => findChat(threadId) !== undefined,
        }),
      POST: async ({ request }) => {
        const params = await chatParamsFromRequest(request).catch(() => null);

        if (params === null) {
          return new Response("Expected a TanStack AI chat request.", {
            status: 400,
          });
        }

        const chat = findChat(params.threadId);

        if (chat === undefined) {
          return new Response("Chat not found.", { status: 404 });
        }

        touchChat(chat);

        const stream = AI.chat({
          adapter: agentModel(),
          messages: params.messages,
          // Snapshots keep a reply's text as it streams, so one the reader stops is still saved.
          middleware: [
            withPersistence(persistence, { snapshotStreaming: true }),
          ],
          runId: params.runId,
          threadId: params.threadId,
          tools: [listFiles, readFile],
          // Answers to a paused run's approvals, so it carries on.
          resume: params.resume,
        }).pipe(Stream.provide(WorkspaceLive));

        return toServerSentEventsResponse(Stream.toAsyncIterable(stream));
      },
    },
  },
});
