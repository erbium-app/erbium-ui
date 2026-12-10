import { isSameEntries } from "./core";
import type { TableOfContentsEntry } from "./core";

interface TableOfContentsNavigateOptions {
  /** Arrive without motion, as keyboard activation does. */
  instant: boolean;
}

/**
 * Where a table of contents gets its entries, finds them on the page, and goes to them. Headings
 * in an article, questions in a chat, and an editor's document are each a source; the parts are
 * the same for all of them.
 */
interface TableOfContentsSource {
  /** Calls `listener` whenever the snapshot changes. A source may start its work with the first one. */
  subscribe: (listener: () => void) => () => void;
  /** The entries in document order. Returns the same array until they change. */
  getSnapshot: () => readonly TableOfContentsEntry[];
  /** The element an entry stands for, or `null` while it is not mounted. */
  getElement: (id: string) => HTMLElement | null;
  /** Brings the reader to an entry. */
  navigate: (id: string, options: TableOfContentsNavigateOptions) => void;
}

const noEntries: readonly TableOfContentsEntry[] = [];

/**
 * The subscription half of a source. `connect` runs while the store has a listener; it publishes
 * entries as they change and returns its cleanup. Equal entries keep the current snapshot.
 */
const createEntriesStore = (
  connect: (
    publish: (entries: readonly TableOfContentsEntry[]) => void
  ) => () => void,
  initial = noEntries
): Pick<TableOfContentsSource, "getSnapshot" | "subscribe"> => {
  const listeners = new Set<() => void>();
  let snapshot = initial;
  let disconnect: (() => void) | null = null;

  const publish = (next: readonly TableOfContentsEntry[]) => {
    if (isSameEntries(snapshot, next)) {
      return;
    }

    snapshot = next;

    for (const listener of listeners) {
      listener();
    }
  };

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      disconnect ??= connect(publish);

      return () => {
        listeners.delete(listener);

        if (listeners.size === 0) {
          disconnect?.();
          disconnect = null;
        }
      };
    },
  };
};

export { createEntriesStore };

export type { TableOfContentsNavigateOptions, TableOfContentsSource };
