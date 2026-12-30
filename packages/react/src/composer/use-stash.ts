import type { Editor } from "@tiptap/core";
import { useEffect, useRef, useSyncExternalStore } from "react";

import { useEditorInstance } from "#editor/context";
import { useStableCallback } from "#internal/use-stable-callback";

import { useComposerActions, useComposerAvailability } from "./controls";
import { useComposerShortcut } from "./shortcut";
import type { ComposerShortcut } from "./shortcut";
import type { ComposerStash } from "./stash";

const nothing = () => null;

/**
 * Follows a stash, and moves the draft in and out of it. The draft set aside comes back by itself
 * once the next one is sent. Call it once per composer.
 */
const useComposerStash = (
  stash: ComposerStash,
  shortcut: ComposerShortcut = null
) => {
  const availability = useComposerAvailability();
  const empty = availability === "empty";

  const stashed = useSyncExternalStore(
    stash.subscribe,
    stash.getSnapshot,
    nothing
  );

  const { load, exchange } = useComposerActions();
  const editor = useEditorInstance();
  const previous = useRef<Editor | null>(null);

  // The composer and the stash trade contents, so a draft is always in exactly one of them.
  const toggle = useStableCallback(() => {
    const kept = stash.getSnapshot();
    const exchanged = exchange(kept);

    if (!exchanged || (!kept && !exchanged.held)) {
      return false;
    }

    if (kept) {
      stash.set(exchanged.held, "restore");
    } else {
      stash.set(exchanged.held);
    }

    return true;
  });

  useComposerShortcut(shortcut, () => {
    toggle();

    return true;
  });

  const resume = useStableCallback(() => {
    const kept = stash.getSnapshot();

    if (kept && load(kept.draft, kept.uploads)) {
      stash.set(null, "restore");
    }
  });

  // An accepted send starts the next draft in a new editor.
  useEffect(() => {
    if (!editor) {
      return;
    }

    if (previous.current && previous.current !== editor) {
      resume();
    }

    previous.current = editor;
  }, [editor, resume]);

  return {
    /** The draft set aside, or `null`. */
    stashed,
    empty,
    /**
     * Sets the draft aside, or brings back the one set aside. With both, they change places.
     * Returns `false`, changing nothing, when there is neither, or when the draft is being sent
     * or has a file that is not uploaded.
     */
    toggle,
    disabled: !empty && availability !== "ready" && availability !== "blocked",
  };
};

export { useComposerStash };
