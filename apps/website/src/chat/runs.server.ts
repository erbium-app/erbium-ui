import type { Command, SessionView } from "@erbium-ui/react/session";
import { initialView, stopView } from "@erbium/showcase/scripted-session";
import type { ScriptSnapshot } from "@erbium/showcase/scripted-session";

import { scriptedRun } from "./agent";
import { supportsTarget } from "./tools";
import type { Saved } from "./tools";

interface Cursor {
  saved: Saved;
  accepted: Set<string>;
  script: readonly ScriptSnapshot[];
  index: number;
  subscribers: Set<(saved: Saved) => void>;
}
declare global {
  // oxlint-disable-next-line no-var -- persist the demo cursor across hot reloads.
  var demoSessions: Map<string, Cursor> | undefined;
}
globalThis.demoSessions ??= new Map<string, Cursor>();
const sessions = globalThis.demoSessions;
const empty = (sessionId: string): Saved => ({
  version: 1,
  view: { ...initialView, sessionId },
  activeRun: null,
});
export const hydrateChat = (id: string) => sessions.get(id)?.saved ?? empty(id);

const publish = (cursor: Cursor, view: SessionView) => {
  cursor.saved = {
    view,
    version: 1,
    activeRun: view.state === "working" ? cursor.saved.activeRun : null,
  };
  for (const notify of cursor.subscribers) {
    notify(cursor.saved);
  }
};
const advance = (cursor: Cursor) => {
  const next = cursor.script[cursor.index + 1];
  if (next === undefined) {
    return;
  }
  const { activeRun } = cursor.saved;
  setTimeout(() => {
    if (activeRun === null || cursor.saved.activeRun !== activeRun) {
      return;
    }
    cursor.index += 1;
    const { view } = cursor.saved;
    const applying = next.view.items.some(
      (row) =>
        row.kind === "Tool" &&
        row.status === "completed" &&
        row.attemptId === view.turn?.attemptId
    );
    const messages = view.messages.map(
      (message): SessionView["messages"][number] =>
        applying && message.delivery === "steering"
          ? { ...message, delivery: "applied" }
          : message
    );
    publish(cursor, {
      ...next.view,
      messages,
      seq:
        view.seq +
        Number(next.view.seq !== cursor.script[cursor.index - 1]?.view.seq),
    });
    advance(cursor);
  }, next.after);
};

const controlRun = (cursor: Cursor, command: Command) => {
  const { action } = command;
  const { view } = cursor.saved;
  if (
    action._tag !== "Control" ||
    action.turnId !== view.turn?.id ||
    cursor.saved.activeRun === null
  ) {
    return { error: "Stale control" };
  }
  if (action.control._tag === "Interrupt") {
    cursor.accepted.add(command.id);
    publish(cursor, stopView({ ...view, seq: view.seq + 1 }));
    return cursor.saved;
  }
  if (action.control._tag !== "Steer") {
    return { error: "Unsupported control" };
  }
  if (cursor.index >= 2) {
    return { error: "Too late to steer" };
  }
  cursor.accepted.add(command.id);
  publish(cursor, {
    ...view,
    seq: view.seq + 1,
    messages: [
      ...view.messages,
      {
        _tag: "Accepted",
        actor: { _tag: "Person", userId: "demo" },
        delivery: "steering",
        command,
      },
    ],
  });
  return cursor.saved;
};

export const startRun = (command: Command) => {
  const { sessionId, id, action } = command;
  const cursor: Cursor = sessions.get(sessionId) ?? {
    saved: empty(sessionId),
    script: [],
    accepted: new Set(),
    index: 0,
    subscribers: new Set(),
  };
  if (cursor.accepted.has(id)) {
    return cursor.saved;
  }
  if (action._tag === "Control") {
    return controlRun(cursor, command);
  }
  if (action._tag !== "Start" && action._tag !== "Message") {
    return { error: "Unsupported action" };
  }
  if (
    cursor.saved.activeRun !== null ||
    (action._tag === "Start") !== !cursor.saved.view.turn
  ) {
    return { error: "Unexpected prompt" };
  }
  if (action._tag === "Start" && !supportsTarget(action.target)) {
    return { error: "Unsupported session settings" };
  }
  const script = scriptedRun(cursor.saved.view, command);
  const [first] = script;
  if (first === undefined) {
    throw new Error("Missing session fixture");
  }
  cursor.accepted.add(id);
  cursor.script = script;
  cursor.index = 0;
  cursor.saved = {
    activeRun: crypto.randomUUID(),
    view: first.view,
    version: 1,
  };
  sessions.set(sessionId, cursor);
  advance(cursor);
  return cursor.saved;
};

export const followRun = (runId: string) => {
  const cursor = [...sessions.values()].find(
    (record) => record.saved.activeRun === runId
  );
  if (!cursor) {
    return null;
  }
  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | undefined;
  return new ReadableStream<Uint8Array>({
    start(controller) {
      const notify = (saved: Saved) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(saved)}\n\n`)
        );
        if (saved.activeRun === null) {
          unsubscribe?.();
          controller.close();
        }
      };
      unsubscribe = () => {
        cursor.subscribers.delete(notify);
      };
      cursor.subscribers.add(notify);
      notify(cursor.saved);
    },
    cancel() {
      unsubscribe?.();
    },
  });
};
