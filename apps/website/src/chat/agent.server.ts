import type { ChatMessage } from "./types";

/*
 * A stand-in agent, so the app runs end to end without a model. It streams a Markdown reply a
 * few characters at a time, as a model would. Replace `replyTo` with your model SDK's text
 * stream; the API route reads any async iterable of strings and passes `signal` through, so
 * stopping a reply cancels the model request as well.
 */

const chunkSize = 6;
const chunkInterval = 20;
const thinkingTime = 500;

const wait = async (milliseconds: number, signal: AbortSignal) => {
  // oxlint-disable-next-line promise/avoid-new -- timers have no promise form outside Node's timers module.
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, milliseconds);

    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
  });
};

const draftReply = (prompt: string, turn: number) => `${
  turn === 1 ? "Here is a first pass" : "Building on that"
}. You asked:

> ${prompt.replaceAll("\n", "\n> ")}

## Plan

1. **Understand** the request and the context of this conversation.
2. **Act** with the tools the agent has, and report each step.
3. **Answer** with the result, and what to check next.

\`\`\`ts
// src/chat/agent.server.ts
export async function* replyTo(messages, signal) {
  yield* model.stream({ messages, signal });
}
\`\`\`

| Part | Where it lives |
| :--- | :------------- |
| Chats | \`src/chat/store.server.ts\` |
| Agent | \`src/chat/agent.server.ts\` |
| Stream | \`src/routes/api/chat.ts\` |

This reply comes from the development agent. Connect a model in \`replyTo\` to answer for real.
`;

/**
 * Streams the agent's reply to the conversation's last prompt.
 *
 * @yields {string} The next piece of the reply.
 */
export const replyTo = async function* replyTo(
  messages: readonly ChatMessage[],
  signal: AbortSignal
) {
  const prompts = messages.filter((message) => message.role === "user");
  const reply = draftReply(prompts.at(-1)?.content ?? "", prompts.length);

  await wait(thinkingTime, signal);

  for (let start = 0; start < reply.length; start += chunkSize) {
    if (signal.aborted) {
      return;
    }

    yield reply.slice(start, start + chunkSize);
    // Chunks arrive in order, one after another.
    // oxlint-disable-next-line no-await-in-loop
    await wait(chunkInterval, signal);
  }
};
