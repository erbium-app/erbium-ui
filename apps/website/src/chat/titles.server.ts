import {
  EventType,
  memoryStream,
  toServerSentEventsResponse,
} from "@tanstack/ai";
import type {
  StreamChunk,
  SummarizationOptions,
  SummarizeAdapter,
} from "@tanstack/ai";
import * as AI from "@tanstack/ai-effect";
import { Effect, Latch, Stream } from "effect";

import { isTitleResult, titleRunId } from "./schema";
import { findChat, nameChat } from "./store.server";

/*
 * Titles a chat from its first prompt with TanStack AI's streaming `summarize`, beside the chat's
 * first run. The stream goes to a log of its own, which the sidebar and the header read, so the
 * title arrives wherever the reader is. A scripted summarizer stands in for a model, as
 * `agentModel` does for chat. To title chats for real, replace `titleModel` with a provider's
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

const titleLength = 48;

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

const summarizeTitle = (text: string) => {
  let title = "";

  for (const word of taskWords(text)) {
    const longer = title === "" ? word : `${title} ${word}`;

    if (longer.length > titleLength) {
      break;
    }

    title = longer;
  }

  return title.charAt(0).toUpperCase() + title.slice(1);
};

/** The name of a chat whose summary failed: its first line. */
const firstLine = (prompt: string) => {
  const line = prompt.trim().split("\n", 1)[0] ?? "";

  return line.length > titleLength
    ? `${line.slice(0, titleLength - 1).trimEnd()}…`
    : line;
};

// How long the scripted summarizer takes to start and then per word, like a model's.
const firstWordMs = 400;
const wordMs = 120;

const pause = async (ms: number) => {
  await Effect.runPromise(Effect.sleep(ms));
};

const resultOf = ({ model, text }: SummarizationOptions<object>) => ({
  model,
  id: crypto.randomUUID(),
  summary: summarizeTitle(text),
  usage: { completionTokens: 0, promptTokens: 0, totalTokens: 0 },
});

/**
 * The events a provider's summarize adapter streams, from the text alone.
 *
 * @yields {StreamChunk} The summary word by word, then the whole result.
 */
// oxlint-disable-next-line eslint/func-style -- a generator has no arrow form.
async function* streamTitle(
  options: SummarizationOptions<object>
): AsyncGenerator<StreamChunk> {
  const { threadId, runId = threadId } = options;
  const messageId = crypto.randomUUID();
  const result = resultOf(options);

  yield { runId, threadId, type: EventType.RUN_STARTED };
  yield { messageId, type: EventType.TEXT_MESSAGE_START, role: "assistant" };
  await pause(firstWordMs);

  for (const [index, word] of result.summary.split(" ").entries()) {
    const delta = index === 0 ? word : ` ${word}`;
    yield { delta, messageId, type: EventType.TEXT_MESSAGE_CONTENT };
    // oxlint-disable-next-line eslint/no-await-in-loop -- the pause between words is the point.
    await pause(wordMs);
  }

  yield { messageId, type: EventType.TEXT_MESSAGE_END };
  yield { type: EventType.CUSTOM, name: "generation:result", value: result };
  yield { runId, threadId, type: EventType.RUN_FINISHED };
}

const titleModel = (): SummarizeAdapter<"erbium-dev-titles", object> => ({
  kind: "summarize",
  model: "erbium-dev-titles",
  name: "erbium-dev",
  summarize: async (options) => await Promise.resolve(resultOf(options)),
  summarizeStream: streamTitle,
  "~types": { providerOptions: {} },
});

// A title arrives quickly or not at all: the chat takes its first line instead.
const titleTimeoutMs = 10_000;

/**
 * Starts titling a new chat and resolves once its log can be read. The chat is named by the
 * summary, or by the prompt's first line when the summary fails.
 */
export const startTitle = Effect.fn("startTitle")(function* start(
  chatId: string,
  prompt: string
) {
  const runId = titleRunId(chatId);
  const started = yield* Latch.make();

  const events = yield* Stream.toAsyncIterableEffect(
    AI.summarize({
      runId,
      adapter: titleModel(),
      maxLength: titleLength,
      stream: true,
      style: "concise",
      text: prompt,
      threadId: chatId,
      timeout: titleTimeoutMs,
    }).pipe(
      Stream.tap((event) => {
        // Named before the result goes out, so a reader who then reloads finds it.
        if (
          event.type === EventType.CUSTOM &&
          event.name === "generation:result" &&
          isTitleResult(event.value) &&
          event.value.summary !== ""
        ) {
          nameChat(chatId, event.value.summary);
        }

        return started.open;
      }),
      Stream.catch((error) =>
        Stream.fromEffectDrain(Effect.logWarning("Untitled chat", error))
      ),
      Stream.ensuring(
        Effect.andThen(
          started.open,
          Effect.sync(() => {
            if (findChat(chatId)?.title === "") {
              nameChat(chatId, firstLine(prompt));
            }
          })
        )
      )
    )
  );

  const log = toServerSentEventsResponse(events, {
    durability: { adapter: memoryStream({ runId }) },
  });

  void log.body?.pipeTo(new WritableStream());

  yield* started.await;
});
