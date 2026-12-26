/* oxlint-disable eslint/no-await-in-loop -- the scripted title streams one word at a time. */
import { Effect } from "effect";

import { findChat, nameChat } from "./store.server";

/*
 * Titles a chat from its first prompt beside the chat's first run, with a scripted summarizer.
 * The stream goes to a log of its own, which the sidebar and the header read, so the title
 * arrives wherever the reader is.
 */

interface TitleEvent {
  summary?: string;
  delta?: string;
  type: "title.completed" | "title.delta";
}

interface TitleRun {
  done: boolean;
  events: TitleEvent[];
  listeners: Set<() => void>;
}

declare global {
  // oxlint-disable-next-line no-var -- a global declaration is how `globalThis` gains a property.
  var erbiumTitleRuns: Map<string, TitleRun> | undefined;
}

globalThis.erbiumTitleRuns ??= new Map();

const runs = globalThis.erbiumTitleRuns;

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
const firstWordMs = 200;
const wordMs = 30;

const sleep = async (ms: number) => {
  // oxlint-disable-next-line promise/avoid-new -- a timer settles the scripted pause.
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const notify = (run: TitleRun) => {
  for (const listener of run.listeners) {
    listener();
  }
};

const emit = (run: TitleRun, event: TitleEvent) => {
  run.events.push(event);
  notify(run);
};

const runTitle = async (chatId: string, prompt: string, run: TitleRun) => {
  try {
    const summary = summarizeTitle(prompt);

    await sleep(firstWordMs);

    for (const [index, word] of summary.split(" ").entries()) {
      if (word === "") {
        continue;
      }

      emit(run, {
        delta: index === 0 ? word : ` ${word}`,
        type: "title.delta",
      });
      await sleep(wordMs);
    }

    if (summary !== "") {
      nameChat(chatId, summary);
    }

    emit(run, { summary, type: "title.completed" });
  } finally {
    if (findChat(chatId)?.title === "") {
      nameChat(chatId, firstLine(prompt));
    }

    run.done = true;
    notify(run);
  }
};

const encoder = new TextEncoder();

/**
 * Starts titling a new chat and resolves once its log can be read. The chat is named by the
 * summary, or by the prompt's first line when the summary is empty.
 */
export const startTitle = (chatId: string, prompt: string) =>
  Effect.sync(() => {
    const runId = `title-${chatId}`;
    const run: TitleRun = {
      done: false,
      events: [],
      listeners: new Set(),
    };

    runs.set(runId, run);
    void runTitle(chatId, prompt, run);
  });

interface StreamControl {
  stop?: () => void;
}

/** A title log from an offset, then live until it ends, as Server-Sent Events. */
export const followTitle = (runId: string, after: number) => {
  const run = runs.get(runId);

  if (run === undefined) {
    return null;
  }

  const stream: StreamControl = {};

  return new ReadableStream<Uint8Array>({
    cancel() {
      stream.stop?.();
    },
    start(controller) {
      let sent = after;
      let closed = false;

      const stop = () => {
        if (closed) {
          return;
        }

        closed = true;
        run.listeners.delete(flush);
      };

      stream.stop = stop;

      const flush = () => {
        if (closed) {
          return;
        }

        try {
          while (sent < run.events.length) {
            const event = run.events[sent];

            if (event === undefined) {
              break;
            }

            sent += 1;
            controller.enqueue(
              encoder.encode(
                `id: ${String(sent)}\ndata: ${JSON.stringify(event)}\n\n`
              )
            );
          }

          if (run.done && sent >= run.events.length) {
            stop();
            controller.close();
          }
        } catch {
          // The reader went away between enqueues; dropping it is harmless.
          stop();
        }
      };

      run.listeners.add(flush);
      flush();
    },
  });
};
