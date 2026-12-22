import {
  createComposerStash,
  readComposerDraft,
} from "@erbium-ui/react/composer";
import type {
  ComposerStash,
  ComposerStashItem,
} from "@erbium-ui/react/composer";
import { Option, Schema } from "effect";
import { useLayoutEffect, useMemo } from "react";

/*
 * Prompts set aside, one list per chat, kept in this browser. Files last as long as the page:
 * after a reload a prompt keeps their names.
 */

const prefix = "erbium-chat-stash:";

const Stored = Schema.fromJsonString(
  Schema.Array(
    Schema.Struct({
      draft: Schema.Unknown,
      id: Schema.String,
      text: Schema.String,
    })
  )
);

const decodeStored = Schema.decodeUnknownOption(Stored);

const read = (key: string): ComposerStashItem[] => {
  try {
    const stored = Option.getOrNull(decodeStored(localStorage.getItem(key)));

    return (stored ?? []).flatMap(({ id, text, draft: value }) => {
      const draft = readComposerDraft(value);

      return draft ? [{ draft, id, text, uploads: [] }] : [];
    });
  } catch {
    // Storage is turned off; prompts stay set aside as long as the page.
    return [];
  }
};

const write = (key: string, items: readonly ComposerStashItem[]) => {
  try {
    if (items.length === 0) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(
        key,
        JSON.stringify(
          items.map(({ draft, id, text }) => ({ draft, id, text }))
        )
      );
    }
  } catch {
    // Storage is full or turned off; prompts stay set aside as long as the page.
  }
};

interface Kept {
  stash: ComposerStash;
  /** Stores the list under a chat's name, and no longer under the one before. */
  storeUnder: (chat: string) => void;
}

const createKept = (): Kept => {
  // Unknown until the page says so, which it does before the list is first read.
  let key: string | null = null;

  const stash = createComposerStash({
    read: () => (key === null ? [] : read(key)),
    write: (items) => {
      if (key !== null) {
        write(key, items);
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
        write(previous, []);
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
 * The prompts set aside in one chat, stored under `chat`. When that changes under a mounted
 * composer, as when a new chat gets its URL, the list goes with it.
 */
export const useChatStash = (threadId: string, chat: string) => {
  const { stash, storeUnder } = useMemo(() => keep(threadId), [threadId]);

  // The composer reads the list as it subscribes, which is after this.
  useLayoutEffect(() => {
    storeUnder(chat);
  }, [storeUnder, chat]);

  return stash;
};
