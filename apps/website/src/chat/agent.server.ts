/* oxlint-disable unicorn/no-array-method-this-argument, jsdoc/require-yields, eslint/func-style, eslint/no-await-in-loop, sonarjs/shorthand-property-grouping, anti-slop/no-unsafe-dictionary-type, anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion, anti-slop/no-conditional-empty-object-spread, sonarjs/no-undefined-assignment, react-doctor/async-parallel, typescript/no-unsafe-type-assertion -- a scripted OpenCode turn yields events in order on timers, with JSON tool data and OpenCode envelopes. */
import type {
  OpenCodeEvent,
  SessionInboxDelivery,
  SessionMessageToolStateCompleted,
} from "@erbium-ui/react/streaming-response";
import { Effect } from "effect";

import type { AgentPrompt } from "./tools";
import { Workspace, WorkspaceLive } from "./workspace.server";

/*
 * A scripted OpenCode session, so the website runs end to end without a model or SDK. Each run
 * emits the OpenCode v2 events a real session emits (`session.status`, `session.step.*`,
 * `session.reasoning.*`, `session.tool.*`, `session.text.*`, `session.inbox.*`), and the client
 * folds them with the same reducer that replays them after a reload. To run a real model, replace
 * `scriptedRun` with an OpenCode client calling `sessions.prompt` and following `events.subscribe`.
 */

export interface ScriptedPrompt {
  readonly delivery: SessionInboxDelivery;
  readonly id: string;
  readonly payload: AgentPrompt;
}

export interface ScriptControl {
  readonly signal: AbortSignal;
  /** Takes the prompts steered before the next model call. */
  readonly takeSteering: () => readonly ScriptedPrompt[];
}

const model = { id: "workspace", providerID: "erbium" } as const;

const tokens = {
  cache: { read: 0, write: 0 },
  input: 2400,
  output: 180,
  reasoning: 90,
};

const aborted = () => new DOMException("The run was stopped.", "AbortError");

const pause = async (ms: number, signal: AbortSignal) => {
  if (signal.aborted) {
    throw aborted();
  }

  // oxlint-disable-next-line promise/avoid-new -- a timer settles the scripted pause.
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, ms);

    const stop = () => {
      clearTimeout(timer);
      reject(aborted());
    };

    signal.addEventListener("abort", stop, { once: true });
  });
};

/** A small, stable number for a string, so a prompt always draws the same picture. */
const hashOf = (text: string) => {
  let hash = 7;

  for (const character of text) {
    hash = (hash * 31 + (character.codePointAt(0) ?? 0)) % 2_147_483_647;
  }

  return hash;
};

/* A stand-in for an image model: a picture drawn from the prompt as SVG. */
export const drawImage = (prompt: string, index: number) => {
  const seed = hashOf(`${prompt}#${String(index)}`);
  const portrait = index % 2 === 1;
  const width = portrait ? 768 : 1024;
  const height = portrait ? 1024 : 768;
  const hue = seed % 360;

  const circles = Array.from({ length: 5 }, (_, circle) => {
    const value = hashOf(`${String(seed)}-${String(circle)}`);
    const x = value % width;
    const y = Math.floor(value / 256) % height;
    const radius = 80 + (value % 220);
    const tone = (hue + 40 * (circle + 1)) % 360;

    return `<circle cx="${String(x)}" cy="${String(y)}" r="${String(radius)}" fill="hsl(${String(tone)} 70% 60% / 0.55)"/>`;
  }).join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(width)} ${String(height)}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${String(hue)} 60% 22%)"/><stop offset="1" stop-color="hsl(${String((hue + 60) % 360)} 70% 45%)"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="40"/></filter></defs><rect width="100%" height="100%" fill="url(#g)"/><g filter="url(#b)">${circles}</g></svg>`;

  return {
    alt: `Generated image ${String(index + 1)} for: ${prompt}`,
    height,
    id: `image-${seed.toString(36)}`,
    src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    width,
  };
};

/** Whether a prompt asks for pictures, which the scripted agent then generates. */
const asksForImages = (prompt: string) =>
  /\b(?:image|images|picture|photo|draw|illustration|poster|generate)\b/iu.test(
    prompt
  );

const draftReply = (prompt: string, turn: number) => `${
  turn === 1 ? "Here is a first pass" : "Building on that"
}. You asked:

> ${prompt.replaceAll("\n", "\n> ")}

## Plan

1. **Understand** the request and the context of this conversation.
2. **Act** with the tools the agent has, and report each step.
3. **Answer** with the result, and what to check next.

\`\`\`ts
// src/chat/runs.server.ts
const prompt = await sdk.sessions.prompt({ sessionID, text });
\`\`\`

| Part | Where it lives |
| :--- | :------------- |
| Chats | \`src/chat/store.server.ts\` |
| Agent | \`src/chat/agent.server.ts\` |
| Runs | \`src/chat/runs.server.ts\` |

This reply comes from the development agent. Replace \`scriptedRun\` with a model to answer for real.
`;

const wordsOf = (text: string) => text.match(/\S+\s*/gu) ?? [];

const chunksOf = (text: string, size = 8) =>
  text.match(new RegExp(`.{1,${String(size)}}`, "gu")) ?? [];

interface ToolCall {
  error?: string;
  input: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  name: string;
  output?: string;
}

const listWorkspace = async () =>
  await Effect.runPromise(
    Effect.flatMap(Workspace, (workspace) => workspace.list).pipe(
      Effect.provide(WorkspaceLive)
    )
  );

const readWorkspace = async (
  path: string
): Promise<{ content?: string; error?: string }> =>
  await Effect.runPromise(
    Effect.flatMap(Workspace, (workspace) => workspace.read(path)).pipe(
      Effect.provide(WorkspaceLive),
      Effect.map((content) => ({ content })),
      Effect.catchTag("FileNotFound", (error) =>
        Effect.succeed({ error: error.message })
      )
    )
  );

/** Runs one scripted OpenCode turn, emitting its events in order. */
export async function* scriptedRun({
  control,
  prompt,
  runId,
  sessionID,
}: {
  control: ScriptControl;
  prompt: ScriptedPrompt;
  runId: string;
  sessionID: string;
}): AsyncGenerator<OpenCodeEvent> {
  const { signal } = control;
  const started = Date.now();
  let sequence = 0;
  let durable = 0;

  const event = (
    type: string,
    data: Record<string, unknown>,
    isDurable = true
  ): OpenCodeEvent => {
    sequence += 1;

    if (isDurable) {
      durable += 1;
    }

    // SAFETY: the script states the OpenCode type and data; the envelope fields are filled here.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a scripted event for the shared reducer.
    return {
      ...(isDurable
        ? {
            durable: {
              aggregateID: sessionID,
              seq: durable,
              version: 1,
            },
          }
        : {}),
      created: started + sequence,
      data,
      id: `evt_${runId}_${String(sequence)}`,
      type,
    } as unknown as OpenCodeEvent;
  };

  const { text } = prompt.payload;
  const turn = 1 + Math.max(0, Math.floor((Date.now() - started) / 1000));
  const assistant1 = `msg_${runId}_step1`;
  const assistant2 = `msg_${runId}_step2`;

  yield event("session.inbox.enqueued", {
    inboxID: prompt.id,
    item: { delivery: prompt.delivery, payload: prompt.payload, type: "user" },
    sessionID,
  });
  yield event("session.status", { sessionID, status: { type: "busy" } }, false);
  yield event("session.execution.started", { sessionID });
  yield event("session.inbox.delivered", { inboxID: prompt.id, sessionID });
  await pause(60, signal);

  yield event("session.step.started", {
    agent: "workspace",
    assistantMessageID: assistant1,
    credentialID: undefined,
    model,
    sessionID,
    started: Date.now(),
  });

  const thinking = asksForImages(text)
    ? `The request asks for pictures of "${text.split("\n", 1)[0] ?? ""}". Generate two takes, one wide and one tall, so there is a choice.`
    : `The question is about "${text.split("\n", 1)[0] ?? ""}". Before answering, list the workspace, read how runs start and look for a README, so the plan points at real files.`;

  yield event("session.reasoning.started", {
    assistantMessageID: assistant1,
    ordinal: 0,
    sessionID,
  });
  await pause(40, signal);

  for (const delta of wordsOf(thinking)) {
    yield event(
      "session.reasoning.delta",
      { assistantMessageID: assistant1, delta, ordinal: 0, sessionID },
      false
    );
    await pause(8, signal);
  }

  yield event("session.reasoning.ended", {
    assistantMessageID: assistant1,
    ordinal: 0,
    sessionID,
    text: thinking,
  });

  let tools: ToolCall[];

  if (asksForImages(text)) {
    tools = [
      {
        input: { prompt: text },
        metadata: { images: [0, 1].map((index) => drawImage(text, index)) },
        name: "generate_image",
        output: "Generated 2 images.",
      },
    ];
  } else {
    const listed = await listWorkspace();
    const taskRun = await readWorkspace("src/chat/runs.server.ts");
    const readme = await readWorkspace("README.md");

    tools = [
      {
        input: {},
        name: "list_files",
        output: JSON.stringify({ paths: listed }),
      },
      {
        input: { path: "src/chat/runs.server.ts" },
        name: "read_file",
        output: JSON.stringify(taskRun),
      },
      readme.error === undefined
        ? {
            input: { path: "README.md" },
            name: "read_file",
            output: JSON.stringify(readme),
          }
        : {
            error: readme.error,
            input: { path: "README.md" },
            name: "read_file",
          },
    ];
  }

  for (const [index, tool] of tools.entries()) {
    const id = `call_${runId}_${String(index + 1)}`;
    const input = JSON.stringify(tool.input);

    yield event("session.tool.input.started", {
      assistantMessageID: assistant1,
      id,
      name: tool.name,
      sessionID,
    });

    for (const delta of chunksOf(input)) {
      await pause(6, signal);
      yield event(
        "session.tool.input.delta",
        { assistantMessageID: assistant1, delta, id, sessionID },
        false
      );
    }

    yield event("session.tool.input.ended", {
      assistantMessageID: assistant1,
      id,
      sessionID,
      text: input,
    });
    yield event("session.tool.called", {
      assistantMessageID: assistant1,
      executed: true,
      id,
      input: tool.input,
      sessionID,
    });

    if (tool.name === "generate_image") {
      await pause(200, signal);
      yield event(
        "session.tool.progress",
        {
          assistantMessageID: assistant1,
          id,
          metadata: { stage: "rendering" },
          sessionID,
        },
        false
      );
    } else {
      await pause(40, signal);
    }

    if (tool.error === undefined) {
      // SAFETY: the scripted tool input and metadata are JSON values.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- scripted JSON data for the completed state.
      const completed: SessionMessageToolStateCompleted = {
        content: [{ text: tool.output ?? "", type: "text" }],
        input: tool.input as SessionMessageToolStateCompleted["input"],
        metadata: tool.metadata as SessionMessageToolStateCompleted["metadata"],
        status: "completed",
      };

      yield event("session.tool.success", {
        assistantMessageID: assistant1,
        content: completed.content,
        executed: true,
        id,
        metadata: completed.metadata,
        sessionID,
      });
    } else {
      yield event("session.tool.failed", {
        assistantMessageID: assistant1,
        error: { message: tool.error, type: "FileNotFound" },
        executed: true,
        id,
        sessionID,
      });
    }
  }

  yield event("session.step.ended", {
    assistantMessageID: assistant1,
    cost: 0.002,
    finish: "tool-calls",
    sessionID,
    tokens,
  });

  const steered = control.takeSteering();

  for (const item of steered) {
    yield event("session.inbox.enqueued", {
      inboxID: item.id,
      item: { delivery: item.delivery, payload: item.payload, type: "user" },
      sessionID,
    });
    yield event("session.inbox.delivered", { inboxID: item.id, sessionID });
  }

  yield event("session.step.started", {
    agent: "workspace",
    assistantMessageID: assistant2,
    credentialID: undefined,
    model,
    sessionID,
    started: Date.now(),
  });
  await pause(40, signal);

  const steeredNote =
    steered.length > 0
      ? `\n\n> Steering: ${steered.map((item) => item.payload.text).join(" ")}\n`
      : "";
  const answer = asksForImages(text)
    ? "Here are two takes, one wide and one tall. Open one to look closer, and describe what to change."
    : `${draftReply(text, turn)}${steeredNote}`;

  yield event("session.text.started", {
    assistantMessageID: assistant2,
    ordinal: 0,
    sessionID,
  });

  for (const delta of wordsOf(answer)) {
    await pause(12, signal);
    yield event(
      "session.text.delta",
      { assistantMessageID: assistant2, delta, ordinal: 0, sessionID },
      false
    );
  }

  yield event("session.text.ended", {
    assistantMessageID: assistant2,
    ordinal: 0,
    sessionID,
    text: answer,
  });
  yield event("session.step.ended", {
    assistantMessageID: assistant2,
    cost: 0.004,
    finish: "stop",
    sessionID,
    tokens,
  });
  yield event("session.execution.succeeded", { sessionID });
  yield event("session.status", { sessionID, status: { type: "idle" } }, false);
}
