import {
  createComposerStash,
  readComposerDraft,
} from "@erbium-ui/react/composer";
import type {
  ComposerHeldDraft,
  ComposerStash,
} from "@erbium-ui/react/composer";
import type { Target } from "@erbium-ui/react/session";
import { Option, Schema } from "effect";
import { useLayoutEffect, useMemo } from "react";

import { Target as TargetSchema } from "@/chat/schema";
import { supportsTarget } from "@/chat/tools";

/*
 * The prompt set aside, one per chat, kept in this browser. Files last as long as the page: after
 * a reload a prompt keeps their names.
 */

const prefix = "erbium-chat-stash:";

const decodeStored = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Unknown)
);

const storedDraft = Schema.is(
  Schema.Struct({ draft: Schema.Unknown, destination: Schema.Unknown })
);

const decodeTarget = Schema.decodeUnknownOption(TargetSchema);

interface Stored extends ComposerHeldDraft {
  destination?: Target | null;
}

const read = (key: string): Stored | null => {
  try {
    const value = Option.getOrNull(decodeStored(localStorage.getItem(key)));

    if (storedDraft(value)) {
      const draft = readComposerDraft(value.draft);
      const decoded = Option.getOrNull(decodeTarget(value.destination));

      return (
        draft && {
          draft,
          uploads: [],
          destination: decoded && supportsTarget(decoded) ? decoded : null,
        }
      );
    }

    const draft = readComposerDraft(value);

    return draft && { draft, uploads: [] };
  } catch {
    // Storage is turned off; the prompt stays set aside as long as the page.
    return null;
  }
};

const write = (key: string, held: Stored | null) => {
  try {
    if (held) {
      localStorage.setItem(
        key,
        JSON.stringify(
          held.destination === undefined
            ? held.draft
            : { draft: held.draft, destination: held.destination }
        )
      );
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
export const useStash = (
  threadId: string,
  chat: string,
  binding?: {
    destination: Target | null;
    changeDestination: (choice: Target | null) => void;
  }
): ComposerStash => {
  const { stash, storeUnder } = useMemo(() => keep(threadId), [threadId]);

  // The composer reads the stash as it subscribes, which is after this.
  useLayoutEffect(() => {
    storeUnder(chat);
  }, [storeUnder, chat]);

  if (!binding) {
    return stash;
  }

  return {
    ...stash,
    set(next, reason) {
      const previous: Stored | null = stash.getSnapshot();

      const saved: Stored | null = next && {
        ...next,
        destination: binding.destination,
      };

      stash.set(saved, reason);

      if (reason === "restore" && previous?.destination !== undefined) {
        binding.changeDestination(previous.destination);
      }
    },
  };
};
