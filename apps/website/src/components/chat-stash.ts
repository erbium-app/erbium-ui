import {
  createComposerStash,
  readComposerDraft,
} from "@erbium-ui/react/composer";
import type {
  ComposerHeldDraft,
  ComposerStash,
} from "@erbium-ui/react/composer";
import { Option, Schema } from "effect";
import { useLayoutEffect, useMemo } from "react";

/*
 * The prompt set aside, one per chat, kept in this browser. Files last as long as the page: after
 * a reload a prompt keeps their names.
 */

const prefix = "erbium-chat-stash:";

const decodeStored = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Unknown)
);

const read = (key: string): ComposerHeldDraft | null => {
  try {
    const draft = readComposerDraft(
      Option.getOrNull(decodeStored(localStorage.getItem(key)))
    );

    return draft && { draft, uploads: [] };
  } catch {
    // Storage is turned off; the prompt stays set aside as long as the page.
    return null;
  }
};

const write = (key: string, held: ComposerHeldDraft | null) => {
  try {
    if (held) {
      localStorage.setItem(key, JSON.stringify(held.draft));
    } else {
      localStorage.removeItem(key);
    }
  } catch {
    // Storage is full or turned off; the prompt stays set aside as long as the page.
  }
};

interface Kept {
  stash: ComposerStash;
  /** Stores the prompt under a chat's name, and no longer under the one before. */
  storeUnder: (chat: string) => void;
}

const createKept = (): Kept => {
  // Unknown until the page says so, which it does before the stash is first read.
  let key: string | null = null;

  const stash = createComposerStash({
    read: () => (key === null ? null : read(key)),
    write: (held) => {
      if (key !== null) {
        write(key, held);
      }
    },
  });

  return {
    stash,
    storeUnder: (chat) => {
      const previous = key;
      key = prefix + chat;

      if (previous !== null && previous !== key) {
        write(key, stash.getSnapshot());
        write(previous, null);
      }
    },
  };
};

const kept = new Map<string, Kept>();

const keep = (threadId: string) => {
  const entry = kept.get(threadId) ?? createKept();

  // The server renders every reader's chats, and reads none of their storage.
  if (!import.meta.env.SSR) {
    kept.set(threadId, entry);
  }

  return entry;
};

/**
 * The prompt set aside in one chat, stored under `chat`. When that changes under a mounted
 * composer, as when a new chat gets its URL, it goes along.
 */
export const useChatStash = (threadId: string, chat: string) => {
  const { stash, storeUnder } = useMemo(() => keep(threadId), [threadId]);

  // The composer reads the stash as it subscribes, which is after this.
  useLayoutEffect(() => {
    storeUnder(chat);
  }, [storeUnder, chat]);

  return stash;
};
