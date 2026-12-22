import { createRandomId } from "#internal/random-id";

/**
 * `waiting` for its turn, `sending` until the host takes it, or `failed`, which holds the prompts
 * behind it until it is retried or removed.
 */
type ComposerQueueStatus = "waiting" | "sending" | "failed";

interface ComposerQueueItem<Message> {
  readonly id: string;
  readonly message: Message;
  readonly status: ComposerQueueStatus;
  /** Why the last attempt failed. */
  readonly reason?: string;
}

interface ComposerQueueState<Message> {
  readonly items: readonly ComposerQueueItem<Message>[];
  /** Nothing goes out until `resume`, such as after the reader stops a reply. */
  readonly paused: boolean;
}

interface ComposerQueue<Message> {
  getSnapshot: () => ComposerQueueState<Message>;
  subscribe: (listener: () => void) => () => void;
  /** Adds a prompt at the end and returns its id. */
  add: (message: Message) => string;
  /** Removes a prompt that is not being sent, and returns it, such as to edit it. */
  take: (id: string) => Message | null;
  /** Moves a prompt to a place in the order, never ahead of one being sent. */
  move: (id: string, index: number) => void;
  /** Lets a failed prompt go out again. */
  retry: (id: string) => void;
  pause: () => void;
  resume: () => void;
  /**
   * Sends the first prompt, if it is waiting, the queue is not paused and none is being sent.
   * Resolve once the host has taken the prompt; a rejection keeps it as failed.
   */
  sendNext: (
    send: (message: Message, id: string) => Promise<void>
  ) => Promise<void>;
}

/**
 * Follow-ups written while the host is busy, sent one at a time and in order. Each keeps its id
 * through edits to the order, and leaves only once the host has taken it. Keep one queue per chat,
 * outside the component, so that it outlives a visit to another chat.
 */
const createComposerQueue = <Message>(): ComposerQueue<Message> => {
  let state: ComposerQueueState<Message> = { items: [], paused: false };
  const listeners = new Set<() => void>();

  const publish = (next: Partial<ComposerQueueState<Message>>) => {
    const items = next.items ?? state.items;

    // A pause belongs to the prompts it held.
    state = {
      items,
      paused: items.length > 0 && (next.paused ?? state.paused),
    };

    for (const listener of listeners) {
      listener();
    }
  };

  const find = (id: string) => state.items.find((item) => item.id === id);

  const without = (id: string) => state.items.filter((item) => item.id !== id);

  const replace = (next: ComposerQueueItem<Message>) => {
    publish({
      items: state.items.map((item) => (item.id === next.id ? next : item)),
    });
  };

  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    add(message) {
      const id = createRandomId();
      publish({ items: [...state.items, { id, message, status: "waiting" }] });

      return id;
    },
    take(id) {
      const item = find(id);

      if (!item || item.status === "sending") {
        return null;
      }

      publish({ items: without(id) });

      return item.message;
    },
    move(id, index) {
      const item = find(id);

      if (!item || item.status === "sending") {
        return;
      }

      const rest = without(id);
      const first = rest[0]?.status === "sending" ? 1 : 0;
      const at = Math.min(Math.max(index, first), rest.length);
      publish({ items: rest.toSpliced(at, 0, item) });
    },
    retry(id) {
      const item = find(id);

      if (item?.status === "failed") {
        replace({ id, message: item.message, status: "waiting" });
      }
    },
    pause() {
      publish({ paused: true });
    },
    resume() {
      publish({ paused: false });
    },
    async sendNext(send) {
      const [item] = state.items;

      if (state.paused || item?.status !== "waiting") {
        return;
      }

      const { id, message } = item;
      replace({ id, message, status: "sending" });

      try {
        await send(message, id);
        publish({ items: without(id) });
      } catch (error) {
        replace({
          id,
          message,
          status: "failed",
          reason: error instanceof Error ? error.message : "Send failed.",
        });
      }
    },
  };
};

export { createComposerQueue };

export type {
  ComposerQueue,
  ComposerQueueItem,
  ComposerQueueState,
  ComposerQueueStatus,
};
