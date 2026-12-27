import type {
  Event,
  SessionItem,
  SessionView,
  Turn,
} from "@erbium-ui/react/session";
import { useCallback, useEffect, useRef, useState } from "react";

/*
 * Static session views for examples that run without a server. Each snapshot is one complete
 * `SessionView`; playback advances an index, and replaying jumps to the last snapshot. Nothing
 * here folds events.
 */

interface ScriptSnapshot {
  /** Milliseconds after the previous snapshot. */
  after: number;
  view: SessionView;
}

interface ScriptTool {
  error?: string;

  name: string;
  output?: string;
}

interface TextScriptOptions {
  delay?: number;
  interval?: number;
  reasoning?: string;
  tools?: readonly ScriptTool[];
}

const showcaseSessionId = "session_showcase";

const showcaseTarget = {
  agentId: "build",
  hostId: "host_showcase",
  revision: 1,
};

const showcaseTurn: Turn = {
  sessionId: showcaseSessionId,
  id: "turn_showcase",
  attemptId: "attempt_showcase",
  commandId: "command_showcase",
  target: showcaseTarget,
};

type Accepted = Event["fact"] & { _tag: "Accepted" };

const acceptedStart = (prompt: string): Accepted => ({
  _tag: "Accepted",
  actor: { _tag: "Person", userId: "person_showcase" },
  command: {
    version: 1,
    id: showcaseTurn.commandId,
    sessionId: showcaseSessionId,
    action: {
      _tag: "Start",
      target: showcaseTarget,
      prompt: { text: prompt },
    },
  },
});

const initialView: SessionView = {
  sessionId: showcaseSessionId,
  seq: 0,
  state: "finished",
  turns: [],
  items: [],
  questions: [],
  messages: [],
  usage: [],
  children: [],
  nativeChildren: [],
  handoffs: [],
};

/** A fresh typed session view with the shared showcase session identity. */
const showcaseView = (overrides: Partial<SessionView> = {}): SessionView => ({
  ...initialView,
  ...overrides,
});

const wordsOf = (text: string) => text.match(/\S+\s*/gu) ?? [];

const previewOf = (itemId: string, revision: number, text: string) => ({
  _tag: "Preview" as const,
  itemId,
  revision,
  text,
});

const withItem = (
  items: readonly SessionItem[],
  next: SessionItem
): SessionItem[] => {
  const index = items.findIndex(
    (row) => row.attemptId === next.attemptId && row.itemId === next.itemId
  );

  if (index === -1) {
    return [...items, next];
  }

  return [...items.slice(0, index), next, ...items.slice(index + 1)];
};

const rowText = (row: SessionItem | undefined) => {
  if (!row) {
    return "";
  }

  if (row.item?._tag === "Text" || row.item?._tag === "ReasoningSummary") {
    return row.item.text;
  }

  return row.preview?.text ?? "";
};

const currentRow = (
  view: SessionView,
  kind: SessionItem["kind"] = "Text"
): SessionItem | undefined =>
  view.items.find(
    (row) => row.attemptId === view.turn?.attemptId && row.kind === kind
  );

const replyScript = (
  text: string,
  { delay = 600, interval = 24, reasoning, tools = [] }: TextScriptOptions = {}
): ScriptSnapshot[] => {
  const snapshots: ScriptSnapshot[] = [];

  const started: SessionView = {
    ...initialView,
    seq: 1,
    state: "working",
    turn: showcaseTurn,
    turns: [showcaseTurn],
    messages: [{ ...acceptedStart(text), delivery: "started" }],
  };

  const push = (after: number, view: SessionView) => {
    snapshots.push({
      after,
      view: {
        ...view,
        seq: snapshots.length + 1,
        sessionId: showcaseSessionId,
        turn: showcaseTurn,
        turns: [showcaseTurn],
      },
    });
  };

  push(0, started);

  let { items } = started;
  let firstText = true;
  let revision = 0;

  if (reasoning !== undefined && reasoning.trim() !== "") {
    const words = wordsOf(reasoning);
    let partial = "";

    for (const [index, word] of words.entries()) {
      partial += word;
      revision += 1;
      items = withItem(items, {
        attemptId: showcaseTurn.attemptId,
        itemId: "reasoning",
        kind: "ReasoningSummary",
        status: "streaming",
        preview: previewOf("reasoning", revision, partial),
      });
      push(index === 0 ? delay : interval, {
        ...started,
        items,
      });
    }

    items = withItem(items, {
      attemptId: showcaseTurn.attemptId,
      itemId: "reasoning",
      kind: "ReasoningSummary",
      status: "completed",
      item: { _tag: "ReasoningSummary", id: "reasoning", text: reasoning },
    });
    push(interval, { ...started, items });
    firstText = false;
  }

  for (const [index, tool] of tools.entries()) {
    const itemId = `call_${String(index + 1)}`;

    items = withItem(items, {
      itemId,
      attemptId: showcaseTurn.attemptId,
      kind: "Tool",
      status: "running",
    });
    push(firstText ? delay : interval, { ...started, items });
    const status = tool.error === undefined ? "completed" : "failed";
    items = withItem(items, {
      itemId,
      status,
      attemptId: showcaseTurn.attemptId,
      kind: "Tool",
      item: {
        status,
        _tag: "Tool",
        id: itemId,
        name: tool.name,

        text: tool.error ?? tool.output ?? "",
      },
    });
    push(interval, { ...started, items });
    firstText = false;
  }

  const words = wordsOf(text);
  let partial = "";

  for (const [index, word] of words.entries()) {
    partial += word;
    revision += 1;
    items = withItem(items, {
      attemptId: showcaseTurn.attemptId,
      itemId: "text",
      kind: "Text",
      status: "streaming",
      preview: previewOf("text", revision, partial),
    });
    push(firstText && index === 0 ? delay : interval, {
      ...started,
      items,
    });
  }

  items = withItem(items, {
    attemptId: showcaseTurn.attemptId,
    itemId: "text",
    kind: "Text",
    status: "completed",
    item: { _tag: "Text", id: "text", text },
  });
  push(interval, {
    ...started,
    state: "finished",
    items,
    usage: [
      {
        attemptId: showcaseTurn.attemptId,
        value: {
          _tag: "Usage",
          inputTokens: 4800,
          outputTokens: 64,
        },
      },
    ],
    end: {
      _tag: "Ended",
      outcome: "finished",
      summary: "The reply finished.",
    },
  });

  return snapshots;
};

const stopView = (view: SessionView): SessionView => ({
  ...view,
  state: "stopped",
  questions: [],
  // A stopped turn has no outstanding child wait.
  // oxlint-disable-next-line sonarjs/no-undefined-assignment -- waiting is optional and cannot be null.
  waiting: undefined,
  items: view.items.map((row) =>
    row.item === undefined
      ? {
          ...row,
          status: "incomplete",
        }
      : row
  ),
  messages: view.messages.map((message) =>
    message.delivery === "steering"
      ? { ...message, delivery: "unconfirmed" }
      : message
  ),
  end: {
    _tag: "Ended",
    outcome: "stopped",
    summary: "Stopped by the person.",
  },
});

interface SnapshotPlayer {
  done: boolean;
  play: (snapshots: readonly ScriptSnapshot[]) => void;
  replay: () => void;
  run: number;
  stop: (view: SessionView) => void;
  view: SessionView;
}

const useSnapshotPlayer = (
  initialSnapshots: readonly ScriptSnapshot[] = [],
  { auto = false }: { auto?: boolean } = {}
): SnapshotPlayer => {
  const [snapshots, setSnapshots] =
    useState<readonly ScriptSnapshot[]>(initialSnapshots);

  const [index, setIndex] = useState(-1);
  const [run, setRun] = useState(auto ? 1 : 0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const play = useCallback((next: readonly ScriptSnapshot[]) => {
    clearTimeout(timer.current);
    setSnapshots(next);
    setIndex(next.length ? 0 : -1);
    setRun((current) => current + 1);
  }, []);

  const replay = useCallback(() => {
    clearTimeout(timer.current);
    setIndex(snapshots.length - 1);
    setRun((current) => current + 1);
  }, [snapshots]);

  const stop = useCallback((view: SessionView) => {
    clearTimeout(timer.current);
    setSnapshots([{ after: 0, view }]);
    setIndex(0);
    setRun((current) => current + 1);
  }, []);

  useEffect((): (() => void) | undefined => {
    if (run === 0 || index >= snapshots.length - 1) {
      return undefined;
    }

    const nextIndex = index + 1;
    const next = snapshots[nextIndex];

    if (next === undefined) {
      return undefined;
    }

    let live = true;
    timer.current = setTimeout(() => {
      if (live) {
        setIndex(nextIndex);
      }
    }, next.after);

    return () => {
      live = false;
      clearTimeout(timer.current);
    };
  }, [index, run, snapshots]);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    []
  );

  const view =
    index < 0 ? initialView : (snapshots[index]?.view ?? initialView);

  return {
    done: snapshots.length > 0 && index >= snapshots.length - 1,
    play,
    replay,
    run,
    stop,
    view,
  };
};

/** Plays static session snapshots, one at a time, advancing an index. */
const useScriptedSession = (
  script: readonly ScriptSnapshot[],
  { auto = false }: { auto?: boolean } = {}
) => {
  const player = useSnapshotPlayer(script, { auto });

  const start = useCallback(() => {
    player.play(script);
  }, [player, script]);

  return {
    done: player.done,
    replay: player.replay,
    run: player.run,
    view: player.view,
    start,
  };
};

export {
  acceptedStart,
  currentRow,
  initialView,
  replyScript,
  rowText,
  showcaseSessionId,
  showcaseTarget,
  showcaseTurn,
  showcaseView,
  stopView,
  useScriptedSession,
  useSnapshotPlayer,
};

export type { ScriptSnapshot, ScriptTool, TextScriptOptions };

const settledReply = (text: string) => {
  const view = replyScript(text).at(-1)?.view;
  const row = view && currentRow(view);

  if (!view || !row) {
    throw new Error("Missing scripted reply");
  }

  return { row, view };
};

const sample = settledReply("The configuration is valid.");

const responseStates: readonly SessionView[] = [
  sample.view,
  showcaseView({ turn: showcaseTurn, turns: [showcaseTurn], state: "working" }),
  ...(
    [
      "working",
      "waitingForPerson",
      "waitingForChildren",
      "failed",
      "stopped",
    ] as const
  ).map((state): SessionView => ({
    ...sample.view,
    state,
    items: [
      {
        attemptId: showcaseTurn.attemptId,
        itemId: "text",
        kind: "Text",
        status:
          state === "failed" || state === "stopped"
            ? "incomplete"
            : "streaming",
        preview: previewOf("text", 1, "Reading the **configuration"),
      },
    ],
    end:
      state === "failed" || state === "stopped"
        ? {
            _tag: "Ended",
            outcome: state,
            summary:
              state === "failed"
                ? "The connection closed."
                : "Stopped by the person.",
          }
        : undefined,
  })),
  {
    ...sample.view,
    state: "failed",
    end: {
      _tag: "Ended",
      outcome: "failed",
      uncertain: true,
      summary: "Refresh history.",
    },
  },
];

export { responseStates, settledReply };
