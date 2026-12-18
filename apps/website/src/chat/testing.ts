import type { TanStackChat } from "@shadcn/helpers/tanstack-ai";
import type { UIMessage } from "@tanstack/ai-react";
import { Schema } from "effect";

/*
 * Test doubles for the agent's endpoints (`/api/chat`), for tests that render the chat. A scripted
 * chat from `@shadcn/helpers/tanstack-ai` stands in for the model, and `scriptedAgent` serves it
 * the way the server does: an AG-UI `RunAgentInput` in, Server-Sent Events out, and an empty
 * saved thread for the chat to load. The server's own behavior (runs, logs, persistence) is
 * tested with the scripted model in `agent.server.ts`, not here.
 */

const RunInput = Schema.Struct({
  messages: Schema.Array(
    Schema.Struct({
      content: Schema.optional(Schema.String),
      id: Schema.String,
      role: Schema.String,
    })
  ),
  runId: Schema.String,
  threadId: Schema.String,
});

const decodeRunInput = Schema.decodeUnknownSync(RunInput);

const encoder = new TextEncoder();

// The wire carries AG-UI messages, `{ content }`; the scripted chat reads UI messages, `{ parts }`.
const uiMessage = ({
  content,
  id,
  role,
}: (typeof RunInput.Type)["messages"][number]): UIMessage => ({
  id,
  parts: content === undefined ? [] : [{ content, type: "text" as const }],
  role: role === "assistant" || role === "system" ? role : "user",
});

/**
 * A `fetch` that serves the agent's endpoints from a scripted chat. It answers each prompt with
 * the script's next reply, as `chat.transport()` does for a client.
 */
export const scriptedAgent = (
  script: TanStackChat,
  { delayMs = 1 }: { delayMs?: number } = {}
) => {
  const connection = script.transport({ delayMs });

  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(
      new URL(input instanceof Request ? input.url : input, "http://site.test"),
      init
    );

    if (request.method === "GET") {
      return Response.json({ activeRun: null, interrupts: null, messages: [] });
    }

    const { messages, runId, threadId } = decodeRunInput(await request.json());

    const events = connection.connect(
      messages.map(uiMessage),
      undefined,
      request.signal,
      { runId, threadId }
    );

    return new Response(
      new ReadableStream<Uint8Array>({
        start: async (controller) => {
          for await (const event of events) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
            );
          }

          controller.close();
        },
      }),
      { headers: { "content-type": "text/event-stream" } }
    );
  };
};
