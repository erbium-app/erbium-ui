import { isResponseBusy } from "@erbium/core/streaming-response";
import type { ResponseStatus } from "@erbium/core/streaming-response";

/**
 * What the chat is doing, as far as the composer is concerned. The names are TanStack AI's
 * statuses, with two it reports apart from them.
 *
 * - `loading`: the transcript is on its way, so nothing can be sent yet.
 * - `ready`: nothing runs. A reply that finished or was stopped ends here.
 * - `submitted`: a reply was asked for, and nothing has arrived.
 * - `streaming`: the reply is arriving, or a run was joined again after a reload.
 * - `asking`: the reply waits for the reader, such as for an answer or an approval.
 * - `error`: the last reply failed. The next prompt can go out.
 */
type ComposerPhase = "loading" | ResponseStatus | "asking";

/** The part of a chat client the composer reads. What `useChat` from TanStack AI returns fits. */
interface ComposerChat {
  status: ResponseStatus;
  /** A run is going, also one that was joined before its status says so. */
  isLoading?: boolean;
  /** The transcript is still being rebuilt. */
  isHydrating?: boolean;
  /** The questions and approvals the reply waits for. */
  interrupts?: readonly object[];
  /** Ends the reply. Without it, the composer never offers Stop. */
  stop?: () => void;
}

/**
 * Reads the phase from the chat. A run that is going comes first: while answers are on their way
 * the client still lists their questions, though the reply no longer waits for the reader.
 */
const composerPhase = ({
  status,
  isLoading = false,
  isHydrating = false,
  interrupts = [],
}: ComposerChat): ComposerPhase => {
  if (isHydrating) {
    return "loading";
  }

  if (isResponseBusy(status)) {
    return status;
  }

  if (isLoading) {
    return "streaming";
  }

  return interrupts.length > 0 ? "asking" : status;
};

/** Whether a reply runs, so a prompt cannot start a turn of its own. */
const isComposerPhaseBusy = (phase: ComposerPhase) =>
  phase === "submitted" || phase === "streaming";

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
 * - `queue`: keeps the draft for after the reply.
 * - `answer`: gives the draft to the question the reply waits on.
 * - `stop`: ends the reply, and holds the queue.
 * - `resume`: lets the held queue go on.
 */
type ComposerActionName = "send" | "queue" | "answer" | "stop" | "resume";

/** How a prompt can go ahead of the queue: into the running reply, or in place of it. */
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
  readonly canAnswer: boolean;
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

  const { phase, held, inLine, canQueue, canStop, canAnswer } = session;

  if (phase === "loading") {
    return { action: "send", reason: "loading" };
  }

  if (isComposerPhaseBusy(phase)) {
    if (canQueue && written) {
      return { action: "queue", reason: blocker };
    }

    return canStop
      ? { action: "stop", reason: null }
      : { action: "send", reason: blocker ?? "replying" };
  }

  if (phase === "asking") {
    if (canAnswer) {
      return { action: "answer", reason: blocker };
    }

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
