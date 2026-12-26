import { isResponseBusy } from "@erbium/core/opencode";
import type {
  ConnectionStatus,
  FormInfo,
  PermissionRequest,
  SessionStatus,
} from "@erbium/core/opencode";

/**
 * What the chat is doing, as far as the composer is concerned, in OpenCode's words.
 *
 * - `loading`: the transcript is on its way, so nothing can be sent yet.
 * - `idle`: nothing runs. A reply that finished, was interrupted or failed ends here.
 * - `busy`: the session is working, or waiting to retry a failed step.
 * - `asking`: the session waits for a permission reply or a form answer.
 */
type ComposerPhase = "loading" | "idle" | "busy" | "asking";

/**
 * The part of an OpenCode session the composer reads: its live status, the permissions and forms
 * it waits on, and the call that interrupts it. Pass these straight from an OpenCode client.
 */
interface ComposerChat {
  /** OpenCode's `session.status` event status. */
  status: SessionStatus;
  /** Pending permission requests (`permission.asked`, cleared by `permission.replied`). */
  permissions?: readonly PermissionRequest[];
  /** Pending forms (`form.created`, cleared by `form.replied` or `form.cancelled`). */
  forms?: readonly FormInfo[];
  /** The client connection status, such as `reconnecting`. */
  connection?: ConnectionStatus;
  /** The transcript is still being rebuilt. */
  isHydrating?: boolean;
  /** Interrupts the turn, such as `sessions.interrupt`. Without it, Stop is not offered. */
  stop?: () => void;
}

/**
 * Reads the phase from the session. A pending request comes first: while a permission or form is
 * open the prompt queues a draft instead of sending it into the waiting turn.
 */
const composerPhase = ({
  status,
  permissions = [],
  forms = [],
  isHydrating = false,
}: ComposerChat): ComposerPhase => {
  if (isHydrating) {
    return "loading";
  }

  if (permissions.length > 0 || forms.length > 0) {
    return "asking";
  }

  return isResponseBusy(status) ? "busy" : "idle";
};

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
 * - `queue`: keeps the draft for after the reply, as an OpenCode `queue` delivery.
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
