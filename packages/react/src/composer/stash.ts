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
  readonly uploads: readonly ComposerUpload[];
}

/** What an exchange took out of the composer: the draft, or `null` when there was none. */
interface ComposerExchange {
  readonly held: ComposerHeldDraft | null;
}

interface ComposerStash {
  /** The draft set aside, or `null`. */
  getSnapshot: () => ComposerHeldDraft | null;
  subscribe: (listener: () => void) => () => void;
  /** Sets a draft aside in place of the one before, or empties the stash with `null`. */
  set: (held: ComposerHeldDraft | null, reason?: "restore") => void;
}

interface ComposerStashOptions {
  /** The stored draft. Read once, when the first part subscribes, so never on the server. */
  read?: () => ComposerHeldDraft | null;
  /** A restore means the previous draft went back into the editor, including a swap. */
  write?: ComposerStash["set"];
}

/**
 * One draft set aside to write something else first. Keep one stash per chat, outside the
 * component, so that it outlives a visit to another chat. A file stays usable for as long as the
 * page; storage can keep the draft alone.
 */
const createComposerStash = ({
  read,
  write,
}: ComposerStashOptions = {}): ComposerStash => {
  let held: ComposerHeldDraft | null = null;
  let hydrated = false;
  const listeners = new Set<() => void>();

  return {
    getSnapshot: () => held,
    subscribe(listener) {
      if (!hydrated) {
        hydrated = true;
        held = read?.() ?? null;
      }

      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    set(next, ...reason) {
      // What is set before the first read is newer than what is stored.
      hydrated = true;
      held = next;
      write?.(held, ...reason);

      for (const listener of listeners) {
        listener();
      }
    },
  };
};

export { createComposerStash };

export type {
  ComposerExchange,
  ComposerHeldDraft,
  ComposerStash,
  ComposerStashOptions,
  ComposerUpload,
};
