import { createRandomId } from "#internal/random-id";

import type { ComposerDraft } from "./core";

/** A file of a draft that the host already has, with the result its upload gave. */
interface ComposerUpload {
  id: string;
  file: File;
  result: unknown;
}

/** A draft taken out of the composer, with everything needed to put it back. */
interface ComposerHeldDraft {
  readonly draft: ComposerDraft;
  /** The draft on one line, to list it by. */
  readonly text: string;
  readonly uploads: readonly ComposerUpload[];
}

interface ComposerStashItem extends ComposerHeldDraft {
  readonly id: string;
}

interface ComposerStash {
  /** The drafts set aside, the latest first. */
  getSnapshot: () => readonly ComposerStashItem[];
  subscribe: (listener: () => void) => () => void;
  /** Sets a draft aside and returns its id. */
  add: (held: ComposerHeldDraft) => string;
  /** Removes a draft, the latest unless given an id, and returns it. */
  take: (id?: string) => ComposerStashItem | null;
  /** Takes the draft set aside since the last send, if there is one, to go back after this one. */
  takeInterrupted: () => ComposerStashItem | null;
}

interface ComposerStashOptions {
  /** Stored drafts. Read once, when the first part subscribes, so never on the server. */
  read?: () => readonly ComposerStashItem[];
  /** Called with every draft after each change. */
  write?: (items: readonly ComposerStashItem[]) => void;
}

const noItems: readonly ComposerStashItem[] = [];

/**
 * Drafts set aside to write something else first. Keep one per chat, outside the component, so
 * that it outlives a visit to another chat. A file stays usable for as long as the page; storage
 * can keep the text alone.
 */
const createComposerStash = ({
  read,
  write,
}: ComposerStashOptions = {}): ComposerStash => {
  let items = noItems;
  let hydrated = false;
  let interrupted: string | null = null;
  const listeners = new Set<() => void>();

  const hydrate = () => {
    if (!hydrated) {
      hydrated = true;
      items = [...items, ...(read?.() ?? noItems)];
    }
  };

  const publish = (next: readonly ComposerStashItem[]) => {
    items = next;
    write?.(items);

    for (const listener of listeners) {
      listener();
    }
  };

  const take = (id = items[0]?.id) => {
    const item = items.find((entry) => entry.id === id);

    if (!item) {
      return null;
    }

    if (interrupted === id) {
      interrupted = null;
    }

    publish(items.filter((entry) => entry !== item));

    return item;
  };

  return {
    take,
    getSnapshot: () => items,
    subscribe(listener) {
      hydrate();
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    add(held) {
      hydrate();
      const id = createRandomId();
      interrupted = id;
      publish([{ ...held, id }, ...items]);

      return id;
    },
    takeInterrupted: () => (interrupted === null ? null : take(interrupted)),
  };
};

export { createComposerStash };

export type {
  ComposerHeldDraft,
  ComposerStash,
  ComposerStashItem,
  ComposerStashOptions,
  ComposerUpload,
};
