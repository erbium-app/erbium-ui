import { useEffect, useSyncExternalStore } from "react";

import { useStableCallback } from "#internal/use-stable-callback";

import type { ComposerQueue, ComposerQueueSend } from "./queue";

interface ComposerQueueOptions<Message> {
  /** Whether the host can take the next prompt now: loaded, connected and not replying. */
  ready: boolean;
  /**
   * Sends one prompt. Resolve once the host has taken it, with `false` when it was called back
   * first, and reject when it is safe to retry.
   */
  send: ComposerQueueSend<Message>;
}

/** Follows a queue and sends its next prompt whenever the host is ready for one. */
const useComposerQueue = <Message>(
  queue: ComposerQueue<Message>,
  { ready, send }: ComposerQueueOptions<Message>
) => {
  const state = useSyncExternalStore(
    queue.subscribe,
    queue.getSnapshot,
    queue.getSnapshot
  );

  const deliver = useStableCallback(send);

  // The prompt whose turn it is. A new one, a retry or a resume asks to send again.
  const [first] = state.items;
  const next = !state.paused && first?.status === "waiting" ? first : null;

  useEffect(() => {
    if (ready && next) {
      void queue.sendNext(deliver);
    }
  }, [queue, next, ready, deliver]);

  return state;
};

export { useComposerQueue };

export type { ComposerQueueOptions };
