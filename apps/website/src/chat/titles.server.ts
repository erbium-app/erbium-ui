import type { SummarizeAdapter } from "@tanstack/ai";
import * as AI from "@tanstack/ai-effect";
import { Effect } from "effect";

import { renameChat } from "./store.server";

/*
 * Titles a chat from its first prompt with TanStack AI's `summarize`. A scripted summarizer stands
 * in for a model, as `agentModel` does for chat: it drops the opening a prompt asks with and keeps
 * the words that name the task. To title chats for real, replace `titleModel` with a provider's
 * summarize adapter, such as `openaiSummarize("…")`.
 */

// Openings that ask rather than name the task, longest first.
const askingOpenings = [
  "can you please",
  "could you please",
  "can you",
  "could you",
  "would you",
  "i want you to",
  "i need you to",
  "help me",
  "please",
];

// Words that carry no meaning in a title.
const fillers = new Set(["a", "an", "the", "me", "my", "our", "us", "some"]);

/** The words of a prompt that name its task, in order. */
const taskWords = (text: string) => {
  const sentence = (text.split(/[.?!\n]/u, 1)[0] ?? "").trim().toLowerCase();

  const opening = askingOpenings.find((words) =>
    sentence.startsWith(`${words} `)
  );

  const rest =
    opening === undefined ? sentence : sentence.slice(opening.length);

  return rest.split(/\s+/u).filter((word) => word !== "" && !fillers.has(word));
};

const summarizeTitle = (text: string, maxLength: number) => {
  const words = taskWords(text);
  const kept: string[] = [];

  for (const word of words) {
    if ([...kept, word].join(" ").length > maxLength) {
      break;
    }

    kept.push(word);
  }

  const title = kept.join(" ");

  return title.charAt(0).toUpperCase() + title.slice(1);
};

// How long the scripted summarizer takes, like a model's usual pause.
const titleLatency = "400 millis";

/** A summarizer that answers from the text alone. */
const titleModel = (): SummarizeAdapter<"erbium-dev-titles", object> => ({
  kind: "summarize",
  model: "erbium-dev-titles",
  name: "erbium-dev",
  summarize: async ({ maxLength = 48, model, text }) =>
    await Effect.runPromise(
      Effect.as(Effect.sleep(titleLatency), {
        model,
        id: crypto.randomUUID(),
        summary: summarizeTitle(text, maxLength),
        usage: { completionTokens: 0, promptTokens: 0, totalTokens: 0 },
      })
    ),
  "~types": { providerOptions: {} },
});

// A title arrives quickly or not at all: the chat keeps its first line instead.
const titleTimeout = "5 seconds";

// The chat keeps the title it has, and the server log says why.
const keepTitle = (cause: unknown) => Effect.logWarning("Untitled chat", cause);

/**
 * Names a chat after its first prompt. A failed or slow summary leaves the title as it is, since
 * the chat already reads by the prompt's first line.
 */
export const titleChat = (id: string, prompt: string) =>
  AI.summarize({
    adapter: titleModel(),
    maxLength: 48,
    style: "concise",
    text: prompt,
    threadId: id,
  }).pipe(
    Effect.timeout(titleTimeout),
    Effect.flatMap(({ summary }) =>
      summary === ""
        ? Effect.void
        : Effect.sync(() => {
            renameChat(id, summary);
          })
    ),
    Effect.catch(keepTitle)
  );
