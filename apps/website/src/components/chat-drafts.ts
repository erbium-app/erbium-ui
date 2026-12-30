import { readComposerDraft } from "@erbium-ui/react/composer";
import type { ComposerDraft } from "@erbium-ui/react/composer";
import type { Target } from "@erbium-ui/react/session";
import { useEventListener } from "@erbium/ui/hooks/use-event-listener";
import { useDebouncer } from "@tanstack/react-pacer/debouncer";
import { Option, Schema } from "effect";
import { useLayoutEffect, useRef, useState } from "react";

import { Target as TargetSchema } from "@/chat/schema";
import { supportsTarget, target } from "@/chat/tools";

/*
 * Unsent prompts, one per chat, kept in this browser. Every record has the time it was written,
 * and a sent or emptied draft leaves one without a draft for a while, so an older write from
 * another tab cannot bring the text back.
 */

const prefix = "erbium-chat-draft:";

const markerLifetime = 24 * 60 * 60 * 1000;

const Entry = Schema.fromJsonString(
  Schema.Struct({
    at: Schema.Number,
    draft: Schema.Unknown,
    destination: Schema.optional(Schema.Unknown),
  })
);

const decodeEntry = Schema.decodeUnknownOption(Entry);

const readEntry = (key: string) =>
  Option.getOrNull(decodeEntry(localStorage.getItem(key)));

// Markers and unreadable records old enough that no tab still holds a write for them.
const prune = (now: number) => {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(prefix)) {
      const entry = readEntry(key);

      if (!entry || (entry.draft === null && now - entry.at > markerLifetime)) {
        localStorage.removeItem(key);
      }
    }
  }
};

const decodeTarget = Schema.decodeUnknownOption(TargetSchema);

const writeDraft = (
  chat: string,
  draft: ComposerDraft | null,
  at: number,
  destination?: Target | null
) => {
  try {
    if ((readEntry(prefix + chat)?.at ?? 0) <= at) {
      localStorage.setItem(
        prefix + chat,
        JSON.stringify({
          at,
          draft,
          destination: draft ? destination : undefined,
        })
      );
    }

    if (draft === null) {
      prune(at);
    }
  } catch {
    // Storage is full or turned off; the draft lasts as long as the page.
  }
};

/** Follows a draft whose chat got its URL, unless that chat already has one of its own. */
const moveDraft = (from: string, to: string) => {
  try {
    const source = readEntry(prefix + from);
    const draft = readComposerDraft(source?.draft);

    if (!source || !draft) {
      return;
    }

    // Keep the original edit time so newer destination edits and deletion markers win.
    writeDraft(to, draft, source.at);
    const destination = readEntry(prefix + to);

    if (destination && destination.at >= source.at) {
      writeDraft(from, null, Date.now());
    }
  } catch {
    // Keep the original when storage cannot be read.
  }
};

/**
 * Stores a chat's draft as it is typed and gives it back when the chat opens. Pass both to the
 * composer. When `chat` changes under a mounted composer, the draft goes with it.
 */
export const useDraft = (chat: string, newChat: boolean) => {
  const [destination, setDestination] = useState<Target | null>(target);
  const latest = useRef<ComposerDraft | null>(null);
  const save = useDebouncer(writeDraft, { wait: 300 });
  const stored = useRef(chat);

  useLayoutEffect(() => {
    if (stored.current !== chat) {
      save.flush();
      moveDraft(stored.current, chat);
      stored.current = chat;
    }
  }, [chat, save]);

  // Before the next chat's composer reads its own, and before the page can be discarded.
  useLayoutEffect(
    () => () => {
      save.flush();
    },
    [save]
  );

  useEventListener(
    () => window,
    "pagehide",
    () => {
      save.flush();
    }
  );
  useEventListener(
    () => document,
    "visibilitychange",
    () => {
      if (document.visibilityState === "hidden") {
        save.flush();
      }
    }
  );

  return {
    destination,
    changeDestination: (choice: Target | null) => {
      setDestination(choice);

      if (newChat && latest.current) {
        save.maybeExecute(chat, latest.current, Date.now(), choice);
      }
    },
    restoreDraft: () => {
      const entry = readEntry(prefix + chat);
      const draft = readComposerDraft(entry?.draft);
      latest.current = draft;

      if (newChat && draft && entry?.destination !== undefined) {
        const decoded = Option.getOrNull(decodeTarget(entry.destination));

        // A missing binding needs an explicit choice before sending.
        setDestination(decoded && supportsTarget(decoded) ? decoded : null);
      }

      return draft;
    },
    onDraftChange: (draft: ComposerDraft | null) => {
      latest.current = draft;
      save.maybeExecute(
        chat,
        draft,
        Date.now(),
        newChat ? destination : undefined
      );

      // A draft that was sent or emptied is gone at once.
      if (draft === null) {
        save.flush();
      }
    },
  };
};
