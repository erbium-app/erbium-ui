import type { Question, State } from "@erbium/core/session";

type ComposerPhase = "loading" | "idle" | "busy" | "asking";

interface ComposerChat {
  state: State;
  questions?: readonly Question[];
  isHydrating?: boolean;
  stop?: () => void;
}

// Transitional input for existing local chat surfaces.
interface LocalChat {
  status: { type: string };
  permissions?: readonly { id: string }[];
  forms?: readonly { id: string }[];
  isHydrating?: boolean;
  stop?: () => void;
}

const composerPhase = (chat: ComposerChat | LocalChat): ComposerPhase => {
  if (chat.isHydrating === true) {
    return "loading";
  }

  if ("status" in chat) {
    if ((chat.permissions?.length ?? 0) > 0 || (chat.forms?.length ?? 0) > 0) {
      return "asking";
    }

    return chat.status.type === "idle" ? "idle" : "busy";
  }

  if (chat.state === "waitingForPerson" || (chat.questions?.length ?? 0) > 0) {
    return "asking";
  }

  return chat.state === "working" || chat.state === "waitingForChildren"
    ? "busy"
    : "idle";
};

export type { LocalChat };

/** Whether a turn runs, so a prompt cannot start one of its own. */
const isComposerPhaseBusy = (phase: ComposerPhase) => phase === "busy";

/** Why the draft itself cannot go anywhere now. */
type ComposerBlocker =
  | "empty"
  | "readonly"
  | "blocked"
  | "uploading"
  | "upload-failed"
  | "missing-attachment"
  | "submitting"
  | "uncertain";

type ComposerAvailability = "ready" | ComposerBlocker;

/**
 * What the submit button does.
 *
 * - `send`: starts a turn with the draft.
 * - `queue`: keeps the draft for after the reply, in the local queue.
 * - `stop`: interrupts the turn, and holds the queue.
 * - `resume`: lets the held queue go on.
 */
type ComposerActionName = "send" | "queue" | "stop" | "resume";

/** How a prompt can go ahead of the queue: into the running turn, or in place of it. */
type ComposerShortcutAction = "steer" | "interrupt";

/** What the decision needs to know of the chat. */
interface ComposerSessionState {
  readonly phase: ComposerPhase;
  /** Prompts wait, and none goes out by itself: the queue is paused, or its first prompt failed. */
  readonly held: boolean;
  /** Prompts wait and go out by themselves, so a new one takes its place behind them. */
  readonly inLine: boolean;
  readonly canQueue: boolean;
  readonly canStop: boolean;
}

/** Why the action cannot run now: the draft, or a chat that cannot take one yet. */
type ComposerActionBlocker = ComposerBlocker | "loading" | "replying";

interface ComposerDecision {
  readonly action: ComposerActionName;
  /** `null` when the action can run. */
  readonly reason: ComposerActionBlocker | null;
}

// The reader has begun something: a draft to queue once whatever holds it is settled.
const drafted = new Set<ComposerAvailability>([
  "ready",
  "uploading",
  "upload-failed",
  "missing-attachment",
  "uncertain",
]);

/**
 * The composer's one action, from the chat, the queue and the draft. Nothing stores it, so it can
 * never disagree with them. A draft that cannot be sent yet keeps its action and says why. Without
 * a session there is no chat to consider, and the action is always `send`.
 */
const decideComposerAction = (
  session: ComposerSessionState | null,
  availability: ComposerAvailability
): ComposerDecision => {
  const blocker = availability === "ready" ? null : availability;
  const written = drafted.has(availability);

  if (session === null) {
    return { action: "send", reason: blocker };
  }

  const { phase, held, inLine, canQueue, canStop } = session;

  if (phase === "loading") {
    return { action: "send", reason: "loading" };
  }

  if (phase === "busy") {
    if (canQueue && written) {
      return { action: "queue", reason: blocker };
    }

    return canStop
      ? { action: "stop", reason: null }
      : { action: "send", reason: blocker ?? "replying" };
  }

  if (phase === "asking") {
    return canQueue && written
      ? { action: "queue", reason: blocker }
      : { action: "send", reason: blocker ?? "replying" };
  }

  if (inLine && written) {
    return { action: "queue", reason: blocker };
  }

  return held && availability === "empty"
    ? { action: "resume", reason: null }
    : { action: "send", reason: blocker };
};

export { composerPhase, decideComposerAction, isComposerPhaseBusy };

export type {
  ComposerActionBlocker,
  ComposerActionName,
  ComposerAvailability,
  ComposerChat,
  ComposerDecision,
  ComposerPhase,
  ComposerSessionState,
  ComposerShortcutAction,
};
