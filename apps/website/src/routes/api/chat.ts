import { createFileRoute } from "@tanstack/react-router";
import { Option, Schema } from "effect";

import { replyTo } from "@/chat/agent.server";
import { ChatRequest, replyIdFor } from "@/chat/schema";
import {
  appendMessage,
  beginReply,
  cancelReply,
  endReply,
  findChat,
} from "@/chat/store.server";

const decodeChatRequest = Schema.decodeUnknownOption(ChatRequest);

/*
 * Streams the agent's reply as plain UTF-8 text, which `useTextStream` reads from
 * `response.body`. A request with a prompt adds it to the chat first; one without answers the
 * chat's last prompt, as a new chat does on its first load. The reply is saved as it streams, so
 * a reply the reader stopped is already saved when the page reloads the chat. A new request
 * cancels the chat's reply still in flight.
 */
export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const decoded = decodeChatRequest(
          await request.json().catch(() => null)
        );

        if (Option.isNone(decoded)) {
          return new Response(
            "Expected { chatId, prompt?: { id, content } }.",
            { status: 400 }
          );
        }

        const body = decoded.value;
        const chat = findChat(body.chatId);

        if (chat === undefined) {
          return new Response("Chat not found.", { status: 404 });
        }

        cancelReply(chat);

        if (body.prompt !== undefined) {
          const { content, id } = body.prompt;

          if (chat.messages.some((message) => message.id === id)) {
            return new Response("The chat already has this prompt.", {
              status: 409,
            });
          }

          appendMessage(chat, "user", content.trim(), id);
        }

        const prompt = chat.messages.at(-1);

        if (prompt?.role !== "user") {
          return new Response("The chat has no prompt to answer.", {
            status: 409,
          });
        }

        const encoder = new TextEncoder();
        const history = [...chat.messages];
        const reply = beginReply(chat, replyIdFor(prompt.id));

        const signal = AbortSignal.any([
          request.signal,
          reply.controller.signal,
        ]);

        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            try {
              for await (const chunk of replyTo(history, signal)) {
                reply.message.content += chunk;
                controller.enqueue(encoder.encode(chunk));
              }

              controller.close();
            } catch (error) {
              controller.error(error);
            } finally {
              endReply(chat, reply);
            }
          },
        });

        return new Response(stream, {
          headers: {
            "Cache-Control": "no-store",
            "Content-Type": "text/plain; charset=utf-8",
          },
        });
      },
    },
  },
});
