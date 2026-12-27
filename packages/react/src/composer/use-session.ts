import { sessionMessage, sessionControl } from "@erbium/core/session";
import type { SessionControls, ComposerAction } from "@erbium/core/session";
import { useEffect, useMemo } from "react";

import { createRandomId } from "#internal/random-id";
import { useStableCallback } from "#internal/use-stable-callback";

import { composerPhase, isComposerPhaseBusy } from "./action";
import type {
  ComposerChat,
  LocalChat,
  ComposerSessionState,
  ComposerShortcutAction,
} from "./action";
import { composerPrompt } from "./core";
import type { ComposerMessage, ComposerReceipt } from "./core";
import { createComposerQueue } from "./queue";
import type { ComposerQueue, ComposerQueueView } from "./queue";
import { createComposerTurn } from "./turn";
import { useComposerQueue } from "./use-queue";

interface ComposerSendDetails {
  /** The same for every attempt at one queued prompt, so the host can recognise it. */
  id: string;
  /** Aborted by Stop. Reject then, unless the host has taken the prompt already. */
  signal: AbortSignal;
  /** Delivery: `queue` waits for the turn to finish; `steer` joins it. */
  delivery: "queue" | "steer";
}

interface ComposerSessionOptions<Message> {
  interruptForFollowUp?: boolean;
  /** The session the composer writes to. */
  chat: ComposerChat | LocalChat;
  /**
   * Starts a turn, with a message command. Resolve
   * once the host has taken the prompt; a reply that begins to stream says so too. Reject when
   * it is safe to send again: the prompt then stays in the draft or the queue.
   */
  send: (
    message: Message,
    details: ComposerSendDetails
  ) => void | Promise<void>;
  /** Holds what is written during a reply. Without it, a draft waits in the box. */
  queue?: ComposerQueue<Message>;
  /**
   * Keeps queued prompts from going out by themselves, such as while offline. Sending a draft
   * is not affected.
   */
  holdQueue?: boolean;
  /**
   * Gives a prompt to the running turn with a steering control. Resolve `true` once the
   * reply has taken it in, or `false` when it ended first, so the prompt waits for its own turn.
   * It needs a queue. Without it, a prompt sent now interrupts the reply and goes out next.
   */
  steer?: (message: Message, details: { id: string }) => Promise<boolean>;
}

/** The chat a composer writes to, for `session` on its root. */
interface ComposerSession<Message> extends ComposerSessionState {
  readonly queue: ComposerQueue<Message> | null;
  /** What `sendNow` does: `null` while there is no reply to steer or interrupt. */
  readonly now: ComposerShortcutAction | null;
  /**
   * Sends, queues or interrupts with a message, as the chat needs, and says whether it was taken.
   * The root calls it; call it yourself from the root's `delivery` to do something before.
   */
  submit: (
    message: Message,
    details?: { intent?: string; operationId?: string }
  ) => Promise<ComposerReceipt>;
  /**
   * Interrupts the turn and holds the queue, as stopping is not a request for the next prompt. A
   * prompt the host has not taken goes back where it came from.
   */
  stop: () => void;
  /** Lets the queue go on, with another try for a prompt that failed. */
  resume: () => void;
  /** Takes a queued prompt ahead of the others, into the running turn or in place of it. */
  sendNow: (id: string) => void;
}

/** A root's session as the parts inside it see it, whatever data its messages carry. */
interface ComposerRootSession extends Omit<
  ComposerSession<never>,
  "queue" | "submit"
> {
  readonly queue: ComposerQueueView<ComposerMessage<unknown>> | null;
}

/**
 * Connects a composer to a session, and decides what happens to a prompt by what the
 * session is doing: it starts a turn, waits in the queue, steers the running turn or waits while a
 * question is open. It also sends what is queued, one at a time, whenever the session
 * is idle. Call it beside the client and pass the result to the root.
 */
const useComposerSession = <Message>({
  chat,
  send,
  queue,
  interruptForFollowUp = true,
  holdQueue = false,
  steer,
}: ComposerSessionOptions<Message>): ComposerSession<Message> => {
  const phase = composerPhase(chat);
  const busy = isComposerPhaseBusy(phase);
  const idle = phase === "idle";

  // Stands in for the queue of a chat without one, and stays empty.
  const noQueue = useMemo(() => createComposerQueue<Message>(), []);
  const line = queue ?? noQueue;
  const turn = useMemo(() => createComposerTurn(), []);

  useEffect(() => {
    if (busy) {
      turn.begin();
    }
  }, [busy, turn]);

  const { items, paused } = useComposerQueue(line, {
    ready: idle && !holdQueue,
    send: async (message, id) =>
      await turn.deliver(async (signal) => {
        await send(message, { delivery: "queue", id, signal });
      }),
  });

  const waiting = items.length > 0;
  const held = waiting && (paused || items[0]?.status === "failed");
  const inLine = waiting && !held;
  const canSteer = steer !== undefined;
  const canStop = chat.stop !== undefined;
  const canQueue = queue !== undefined;
  let now: ComposerShortcutAction | null = null;

  const canInterrupt = canStop && interruptForFollowUp;

  if (busy && canQueue && (canSteer || canInterrupt)) {
    now = canSteer ? "steer" : "interrupt";
  }

  const end = () => {
    turn.cancel();
    chat.stop?.();
  };

  const sendNow = useStableCallback((id: string) => {
    if (now === "steer" && steer) {
      void line.steer(id, async (message) => await steer(message, { id }));
    } else if (now === "interrupt") {
      line.retry(id);
      line.move(id, 0);
      line.resume();
      end();
    }
  });

  const submit = useStableCallback(
    async (
      message: Message,
      {
        intent,
        operationId = createRandomId(),
      }: { intent?: string; operationId?: string } = {}
    ): Promise<ComposerReceipt> => {
      // Never ahead of prompts that are about to go out, though ahead of those that are held.
      const wait = busy || phase === "asking" || inLine;

      if (wait && canQueue) {
        const id = line.add(message);

        if (intent === "steer") {
          sendNow(id);
        }

        return { kind: "accepted", operationId };
      }

      if (!idle) {
        return {
          operationId,
          kind: "rejected",
          reason: "The chat cannot take a prompt yet.",
        };
      }

      try {
        const taken = await turn.deliver(async (signal) => {
          await send(message, { delivery: "queue", id: operationId, signal });
        });

        return { kind: taken ? "accepted" : "canceled", operationId };
      } catch (error) {
        return {
          operationId,
          kind: "rejected",
          reason: error instanceof Error ? error.message : "Send failed.",
        };
      }
    }
  );

  const stop = useStableCallback(() => {
    if (busy && canStop) {
      line.pause();
      end();
    }
  });

  const resume = useStableCallback(() => {
    const [first] = line.getSnapshot().items;

    if (first) {
      line.retry(first.id);
    }

    line.resume();
  });

  return useMemo(
    () => ({
      canQueue,
      canStop,
      held,
      inLine,
      now,
      phase,
      resume,
      sendNow,
      stop,
      submit,
      queue: queue ?? null,
    }),
    [
      canQueue,
      canStop,
      held,
      inLine,
      now,
      phase,
      queue,
      resume,
      sendNow,
      stop,
      submit,
    ]
  );
};

export { useComposerSession };

export type {
  ComposerRootSession,
  ComposerSendDetails,
  ComposerSession,
  ComposerSessionOptions,
};

export interface SessionComposerOptions extends SessionControls {
  isHydrating?: boolean;
  queue?: ComposerQueue<ComposerMessage<unknown>>;
  onAction: (
    action: ComposerAction,
    id: string,
    signal?: AbortSignal
  ) => void | Promise<void>;
  onError: (error: Error) => void;
}

export const useSessionComposer = (options: SessionComposerOptions) => {
  const { view, onAction, queue, onError } = options;
  const interrupt = sessionControl(options, { _tag: "Interrupt" });

  const canSteer =
    sessionControl(options, { _tag: "Steer", prompt: { text: "" } }) !== null;

  const blocked =
    view.state === "failed" ||
    view.state === "stopped" ||
    view.end?.uncertain === true;

  const chat: ComposerChat = {
    ...view,
    isHydrating: blocked || options.isHydrating === true,
  };

  if (interrupt) {
    const stop = async () => {
      await onAction(interrupt, createRandomId());
    };

    chat.stop = () => {
      stop().catch(onError);
    };
  }

  const settings: ComposerSessionOptions<ComposerMessage<unknown>> = {
    chat,
    interruptForFollowUp: false,
    send: async (message, { id, signal }) => {
      const action = sessionMessage(options, composerPrompt(message));

      if (!action) {
        throw new Error("This session cannot accept that prompt.");
      }

      await onAction(action, id, signal);
    },
  };

  if (queue) {
    settings.queue = queue;
  }

  if (canSteer) {
    settings.steer = async (message, { id }) => {
      const action = sessionControl(options, {
        _tag: "Steer",
        prompt: composerPrompt(message),
      });

      if (!action) {
        return false;
      }

      await onAction(action, id);

      return true;
    };
  }

  return useComposerSession(settings);
};
