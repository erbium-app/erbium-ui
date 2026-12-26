/* oxlint-disable unicorn/prefer-single-call, unicorn/no-useless-spread, unicorn/no-useless-undefined, sonarjs/no-duplicate-string, anti-slop/require-readable-spacing, react/exhaustive-effect-dependencies, anti-slop/no-conditional-empty-object-spread, anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion, anti-slop/no-unsafe-dictionary-type, sonarjs/no-undefined-assignment, sonarjs/shorthand-property-grouping, typescript/no-unsafe-type-assertion, eslint/no-await-in-loop, typescript/strict-boolean-expressions -- Scripted OpenCode events are plain JSON envelopes for the showcase reducer, built with the same types a client receives. */
import {
  applySessionEvent,
  initialSessionState,
  reduceSessionEvents,
} from "@erbium-ui/react/streaming-response";
import type {
  OpenCodeEvent,
  OpenCodeSessionState,
} from "@erbium-ui/react/streaming-response";
import { useCallback, useEffect, useRef, useState } from "react";

/*
 * Scripted OpenCode v2 events for examples that run without a server. Each step is one real
 * `OpenCodeEvent` (its `type` and `data` are the ones an OpenCode client receives) and the delay
 * before it. Examples fold them with the same reducer as a live client, or replay them at once.
 */

interface ScriptStep {
  /** Milliseconds after the previous step. */
  after: number;
  event: OpenCodeEvent;
}

const startTime = 1_760_000_000_000;
const sessionID = "ses_showcase";
const assistantMessageID = "msg_reply";
const model = { id: "claude-sonnet", providerID: "anthropic" } as const;

const tokens = {
  cache: { read: 1200, write: 0 },
  input: 4800,
  output: 64,
  reasoning: 0,
};

interface ScriptPushOptions {
  after?: number;
  durable?: boolean;
}

/**
 * A small builder for one session's event stream. `push` fills the event envelope (`id`,
 * `created`, `durable`), so each step only states its OpenCode `type` and `data`.
 */
const createScript = (session = sessionID) => {
  const steps: ScriptStep[] = [];
  let created = startTime;
  let sequence = 0;

  const push = (
    type: string,
    // oxlint-disable-next-line anti-slop/no-unknown-parameters -- scripted event data is the OpenCode JSON payload.
    data: unknown,
    { after = 0, durable = true }: ScriptPushOptions = {}
  ) => {
    created += after;
    sequence += 1;

    const event = {
      ...(durable
        ? {
            durable: {
              aggregateID: session,
              seq: sequence,
              version: 1,
            },
          }
        : {}),
      created,
      data,
      id: `evt_${String(sequence).padStart(4, "0")}`,
      type,
    };

    // SAFETY: the builder states the OpenCode type and data; the envelope fields are filled here.
    const openCodeEvent = event as unknown as OpenCodeEvent;

    steps.push({ after, event: openCodeEvent });

    return openCodeEvent;
  };

  return {
    get created() {
      return created;
    },
    push,
    session,
    steps,
  };
};

interface ScriptTool {
  error?: string;
  executed?: boolean;
  input: Record<string, unknown>;
  name: string;
  output?: string;
  progress?: Record<string, unknown>;
}

interface TextScriptOptions {
  agent?: string;
  delay?: number;
  interval?: number;
  reasoning?: string;
  tools?: readonly ScriptTool[];
}

/** Pushes one tool entry through streaming input, running with progress, and its result. */
const pushTool = (
  script: ReturnType<typeof createScript>,
  tool: ScriptTool,
  id: string,
  after: number
) => {
  script.push(
    "session.tool.input.started",
    {
      assistantMessageID,
      id,
      name: tool.name,
      sessionID,
    },
    { after }
  );

  const json = JSON.stringify(tool.input);

  for (const delta of json.match(/.{1,8}/gu) ?? []) {
    script.push(
      "session.tool.input.delta",
      {
        assistantMessageID,
        delta,
        id,
        sessionID,
      },
      { after: Math.min(40, after), durable: false }
    );
  }

  script.push(
    "session.tool.input.ended",
    { assistantMessageID, id, sessionID, text: json },
    { after: 60 }
  );
  script.push(
    "session.tool.called",
    {
      assistantMessageID,
      executed: tool.executed ?? true,
      id,
      input: tool.input,
      sessionID,
    },
    { after: 60 }
  );

  if (tool.progress !== undefined) {
    script.push(
      "session.tool.progress",
      {
        assistantMessageID,
        id,
        metadata: tool.progress,
        sessionID,
      },
      { after: 300, durable: false }
    );
  }

  if (tool.error === undefined) {
    script.push(
      "session.tool.success",
      {
        assistantMessageID,
        content: [{ text: tool.output ?? "", type: "text" }],
        executed: tool.executed ?? true,
        id,
        sessionID,
      },
      { after: 300 }
    );
  } else {
    script.push(
      "session.tool.failed",
      {
        assistantMessageID,
        error: { message: tool.error, type: "ToolError" },
        executed: tool.executed ?? true,
        id,
        sessionID,
      },
      { after: 300 }
    );
  }
};

/** Splits text into word-sized deltas, keeping each word's trailing space. */
const wordsOf = (text: string) => text.match(/\S+\s*/gu) ?? [];

/** A reply that thinks, calls tools and streams Markdown as OpenCode events, then finishes. */
const textScript = (
  text: string,
  {
    agent = "build",
    delay = 600,
    interval = 24,
    reasoning,
    tools = [],
  }: TextScriptOptions = {}
): ScriptStep[] => {
  const script = createScript();

  script.push(
    "session.status",
    { sessionID, status: { type: "busy" } },
    { durable: false }
  );
  script.push("session.execution.started", { sessionID });
  script.push("session.step.started", {
    agent,
    assistantMessageID,
    credentialID: undefined,
    model,
    sessionID,
    started: script.created,
  });

  let first = true;

  if (reasoning !== undefined && reasoning.trim() !== "") {
    script.push(
      "session.reasoning.started",
      { assistantMessageID, ordinal: 0, sessionID },
      { after: delay }
    );

    for (const delta of wordsOf(reasoning)) {
      script.push(
        "session.reasoning.delta",
        { assistantMessageID, delta, ordinal: 0, sessionID },
        { after: interval, durable: false }
      );
    }

    script.push(
      "session.reasoning.ended",
      { assistantMessageID, ordinal: 0, sessionID, text: reasoning },
      { after: interval }
    );
    first = false;
  }

  for (const [index, tool] of tools.entries()) {
    pushTool(
      script,
      tool,
      `call_${String(index + 1)}`,
      first ? delay : interval
    );
    first = false;
  }

  script.push(
    "session.text.started",
    { assistantMessageID, ordinal: 0, sessionID },
    { after: first ? delay : interval }
  );

  for (const delta of wordsOf(text)) {
    script.push(
      "session.text.delta",
      { assistantMessageID, delta, ordinal: 0, sessionID },
      { after: interval, durable: false }
    );
  }

  script.push(
    "session.text.ended",
    { assistantMessageID, ordinal: 0, sessionID, text },
    { after: interval }
  );
  script.push("session.step.ended", {
    assistantMessageID,
    cost: 0.004,
    finish: "stop",
    sessionID,
    tokens,
  });
  script.push("session.execution.succeeded", { sessionID });
  script.push(
    "session.status",
    { sessionID, status: { type: "idle" } },
    { durable: false }
  );

  return script.steps;
};

/** Plays scripted OpenCode events through the reducer, one at a time. */
const useScriptedSession = (
  script: readonly ScriptStep[],
  { auto = false }: { auto?: boolean } = {}
) => {
  const [state, setState] = useState<OpenCodeSessionState>(initialSessionState);
  const [index, setIndex] = useState(auto ? 0 : -1);
  const [run, setRun] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const start = useCallback(() => {
    clearTimeout(timer.current);
    setState(initialSessionState);
    setIndex(0);
    setRun((current) => current + 1);
  }, []);

  const replay = useCallback(() => {
    clearTimeout(timer.current);
    setIndex(script.length);
    setState(reduceSessionEvents(script.map((step) => step.event)));
    setRun((current) => current + 1);
  }, [script]);

  useEffect(() => {
    if (index < 0 || index >= script.length) {
      return undefined;
    }

    const step = script[index];

    if (step === undefined) {
      return undefined;
    }

    let live = true;
    timer.current = setTimeout(() => {
      if (live) {
        setState((current) => applySessionEvent(current, step.event));
        setIndex((current) => current + 1);
      }
    }, step.after);

    return () => {
      live = false;
      clearTimeout(timer.current);
    };
  }, [index, script, run]);

  return {
    done: index >= script.length,
    replay,
    run,
    start,
    state,
  };
};

/** A tool script: partial input, running with progress, then success or an error. */
const toolScript = (tool: ScriptTool & { id?: string }): ScriptStep[] => {
  const script = createScript();

  script.push(
    "session.status",
    { sessionID, status: { type: "busy" } },
    { durable: false }
  );
  script.push("session.execution.started", { sessionID });
  script.push("session.step.started", {
    agent: "build",
    assistantMessageID,
    credentialID: undefined,
    model,
    sessionID,
    started: script.created,
  });
  pushTool(script, tool, tool.id ?? "call_showcase", 400);
  script.push("session.step.ended", {
    assistantMessageID,
    cost: 0.001,
    finish: "stop",
    sessionID,
    tokens,
  });
  script.push("session.execution.succeeded", { sessionID });
  script.push(
    "session.status",
    { sessionID, status: { type: "idle" } },
    { durable: false }
  );

  return script.steps;
};

export { createScript, sessionID, textScript, toolScript, useScriptedSession };

export type { ScriptStep, ScriptTool };
