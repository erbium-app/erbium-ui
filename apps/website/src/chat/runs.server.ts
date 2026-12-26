/* oxlint-disable eslint/no-await-in-loop, promise/avoid-new, anti-slop/no-unsafe-dictionary-type, anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion, anti-slop/no-conditional-empty-object-spread, sonarjs/shorthand-property-grouping, sonarjs/no-undefined-assignment -- the run log stores OpenCode events and wakes readers as the scripted turn advances. */
import {
  applySessionEvent,
  initialSessionState,
} from "@erbium-ui/react/streaming-response";
import type {
  OpenCodeEvent,
  OpenCodeSessionState,
  PromptFileAttachment,
} from "@erbium-ui/react/streaming-response";

import { scriptedRun } from "./agent.server";
import type { ScriptedPrompt } from "./agent.server";
import type { PromptInput } from "./schema";

/*
 * The agent's runs. A run starts on the server, emits OpenCode v2 events into its log, and every
 * reader follows that log: the page that sent the prompt, a reload and a second tab are all
 * readers, so a reload never ends a run. Only Stop interrupts it. The session view is folded with
 * the same reducer the client uses, so live and replayed events give the same transcript.
 */

interface StoredChat {
  state: OpenCodeSessionState;
  active?: { base: OpenCodeSessionState; runId: string };
}

interface PendingSteer {
  prompt: ScriptedPrompt;
  resolve: (taken: boolean) => void;
}

interface RunRecord {
  abort: AbortController;
  acceptingSteer: boolean;
  done: boolean;
  events: OpenCodeEvent[];
  id: string;
  listeners: Set<() => void>;
  pendingSteer: Map<string, PendingSteer>;
  threadId: string;
}

declare global {
  // oxlint-disable-next-line no-var -- a global declaration is how `globalThis` gains a property.
  var erbiumOpenCode:
    | {
        active: Map<string, RunRecord>;
        chats: Map<string, StoredChat>;
        runs: Map<string, RunRecord>;
      }
    | undefined;
}

globalThis.erbiumOpenCode ??= {
  active: new Map(),
  chats: new Map(),
  runs: new Map(),
};

const store = globalThis.erbiumOpenCode;

const encoder = new TextEncoder();

const notify = (run: RunRecord) => {
  for (const listener of run.listeners) {
    listener();
  }
};

const push = (run: RunRecord, event: OpenCodeEvent) => {
  run.events.push(event);
  const chat = store.chats.get(run.threadId);

  if (chat !== undefined) {
    chat.state = applySessionEvent(chat.state, event);
  }

  notify(run);
};

const synthetic = (
  run: RunRecord,
  type: string,
  data: Record<string, unknown>
): OpenCodeEvent =>
  // SAFETY: a synthetic lifecycle event for the scripted run, with the OpenCode envelope.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- built with the envelope fields below.
  ({
    created: Date.now(),
    data,
    id: `evt_${run.id}_${String(run.events.length + 1)}`,
    type,
  }) as unknown as OpenCodeEvent;

const toFileAttachment = (file: {
  description?: string | undefined;
  name?: string | undefined;
  uri: string;
}): PromptFileAttachment => {
  if (file.uri.startsWith("data:")) {
    const comma = file.uri.indexOf(",");
    const header = file.uri.slice(5, comma);
    const mime = header.split(";")[0] ?? "application/octet-stream";
    const data = file.uri.slice(comma + 1);

    return {
      data,
      ...(file.description === undefined
        ? {}
        : { description: file.description }),
      mime,
      ...(file.name === undefined ? {} : { name: file.name }),
      source: { type: "inline" },
    };
  }

  return {
    data: "",
    ...(file.description === undefined
      ? {}
      : { description: file.description }),
    mime: "application/octet-stream",
    ...(file.name === undefined ? {} : { name: file.name }),
    source: { type: "uri", uri: file.uri },
  };
};

type ChatPrompt = typeof PromptInput.Type;

const promptPayload = (prompt: ChatPrompt) => ({
  metadata: prompt.metadata,
  text: prompt.text,
  ...(prompt.files === undefined || prompt.files.length === 0
    ? {}
    : { files: prompt.files.map(toFileAttachment) }),
});

const rewind = (
  state: OpenCodeSessionState,
  promptID: string
): OpenCodeSessionState => {
  const at = state.messages.findIndex(
    (message) => message.type === "user" && message.id === promptID
  );

  return at === -1
    ? state
    : {
        ...state,
        messages: state.messages.slice(0, at),
        status: { type: "idle" },
      };
};

/** Takes the prompts steered before the next model call, and closes steering for the rest of the turn. */
const takeSteering = (run: RunRecord) => {
  run.acceptingSteer = false;
  const taken = [...run.pendingSteer.values()];

  run.pendingSteer.clear();

  for (const item of taken) {
    item.resolve(true);
  }

  return taken.map((item) => item.prompt);
};

const drive = async (run: RunRecord, prompt: ScriptedPrompt) => {
  const script = scriptedRun({
    control: {
      signal: run.abort.signal,
      takeSteering: () => takeSteering(run),
    },
    prompt,
    runId: run.id,
    sessionID: run.threadId,
  });

  try {
    for await (const event of script) {
      if (run.abort.signal.aborted) {
        break;
      }

      push(run, event);
    }
  } catch (error) {
    if (run.abort.signal.aborted) {
      push(
        run,
        synthetic(run, "session.execution.interrupted", {
          reason: "user",
          sessionID: run.threadId,
        })
      );
    } else {
      push(
        run,
        synthetic(run, "session.execution.failed", {
          error: {
            message: error instanceof Error ? error.message : "The run failed.",
            type: "RunError",
          },
          sessionID: run.threadId,
        })
      );
    }
  } finally {
    const chat = store.chats.get(run.threadId);

    if (chat?.state.status.type !== "idle") {
      push(
        run,
        synthetic(run, "session.status", {
          sessionID: run.threadId,
          status: { type: "idle" },
        })
      );
    }

    for (const pending of run.pendingSteer.values()) {
      pending.resolve(false);
    }

    run.pendingSteer.clear();
    run.done = true;
    store.active.delete(run.threadId);

    if (chat?.active?.runId === run.id) {
      chat.active = undefined;
    }

    notify(run);
  }
};

interface StartRunInput {
  id?: string | undefined;
  prompt: ChatPrompt;
  runId: string;
  threadId: string;
}

/**
 * Starts a run for a prompt and resolves once it is under way. It returns the session state the
 * run starts from, which is the client's base as it follows the run's events.
 */
export const startRun = (input: StartRunInput) => {
  if (store.active.has(input.threadId)) {
    return null;
  }

  const existing = store.chats.get(input.threadId);
  const promptID = input.id ?? `msg_${crypto.randomUUID()}`;
  const base = rewind(existing?.state ?? initialSessionState, promptID);
  const chat: StoredChat = {
    active: { base, runId: input.runId },
    state: base,
  };

  store.chats.set(input.threadId, chat);

  const abort = new AbortController();
  const run: RunRecord = {
    abort,
    acceptingSteer: true,
    done: false,
    events: [],
    id: input.runId,
    listeners: new Set(),
    pendingSteer: new Map(),
    threadId: input.threadId,
  };

  store.active.set(input.threadId, run);
  store.runs.set(input.runId, run);
  const prompt: ScriptedPrompt = {
    delivery: "queue",
    id: promptID,
    payload: promptPayload(input.prompt),
  };

  void drive(run, prompt);

  return { runId: input.runId, state: base };
};

/** The saved transcript and any run still going, for a page that opens or reloads a chat. */
export const hydrateChat = (threadId: string) => {
  const chat = store.chats.get(threadId);

  if (chat === undefined) {
    return { activeRun: null, state: initialSessionState };
  }

  return chat.active === undefined
    ? { activeRun: null, state: chat.state }
    : { activeRun: chat.active.runId, state: chat.active.base };
};

interface StreamControl {
  stop?: () => void;
}

/** A run's events from an offset, then live until it ends, as Server-Sent Events. */
export const followRun = (runId: string, after: number) => {
  const run = store.runs.get(runId);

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

      const cleanup = () => {
        run.listeners.delete(flush);
      };

      const stop = () => {
        if (closed) {
          return;
        }

        closed = true;
        cleanup();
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

/** Stop: interrupts the turn, if it is still going. */
export const cancelRun = (threadId: string, runId: string) => {
  const run = store.runs.get(runId);

  if (run !== undefined && run.threadId === threadId && !run.done) {
    run.abort.abort();
  }
};

/** Gives a prompt to the running turn before its next model call, or `false` when none accepts it. */
export const steerRun = async (prompt: {
  id: string;
  metadata?: Record<string, unknown> | undefined;
  text: string;
  threadId: string;
}): Promise<boolean> => {
  const run = store.active.get(prompt.threadId);

  if (run === undefined || run.done || !run.acceptingSteer) {
    return false;
  }

  const asked = run.pendingSteer.get(prompt.id);

  if (asked) {
    return await new Promise<boolean>((resolve) => {
      const original = asked.resolve;

      // One place in line, one answer; every caller waits on the same promise.
      asked.resolve = (taken) => {
        original(taken);
        resolve(taken);
      };
    });
  }

  const payload = {
    metadata: prompt.metadata,
    text: prompt.text,
  };

  // oxlint-disable-next-line promise/avoid-new -- resolved when the turn reaches its next model call.
  return await new Promise<boolean>((resolve) => {
    run.pendingSteer.set(prompt.id, {
      prompt: { delivery: "steer", id: prompt.id, payload },
      resolve,
    });
  });
};
