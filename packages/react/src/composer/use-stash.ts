import type { Editor } from "@tiptap/core";
import { useEffect, useRef, useSyncExternalStore } from "react";

import { useEditorInstance } from "#editor/context";
import { useStableCallback } from "#internal/use-stable-callback";

import { useComposerActions } from "./controls";
import type { ComposerStash } from "./stash";

const noItems: ReturnType<ComposerStash["getSnapshot"]> = [];

const noItemsOnServer = () => noItems;

/**
 * Follows a stash, and sets the draft aside or brings one back. A draft set aside to send
 * something else first comes back by itself once that is sent.
 */
const useComposerStash = (stash: ComposerStash) => {
  const items = useSyncExternalStore(
    stash.subscribe,
    stash.getSnapshot,
    noItemsOnServer
  );

  const { load, unload } = useComposerActions();
  const editor = useEditorInstance();
  const previous = useRef<Editor | null>(null);

  const restore = useStableCallback((id?: string) => {
    const wanted = id ?? stash.getSnapshot()[0]?.id;
    const item = stash.getSnapshot().find((entry) => entry.id === wanted);

    // Loaded first: over unsent text nothing moves, and the draft stays set aside.
    return item !== undefined && load(item.draft, item.uploads)
      ? stash.take(item.id) !== null
      : false;
  });

  const resume = useStableCallback(() => {
    const item = stash.takeInterrupted();

    if (item && !load(item.draft, item.uploads)) {
      stash.add(item);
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
    items,
    /**
     * Puts a draft back in an empty composer, the latest unless given an id. Returns `false` over
     * unsent text.
     */
    restore,
    /**
     * Sets the draft aside and empties the composer. Returns `false`, changing nothing, when it
     * is empty, is being sent or has a file that is not uploaded.
     */
    stash: () => {
      const held = unload();

      return held !== null && stash.add(held) !== "";
    },
    remove: (id: string) => {
      stash.take(id);
    },
  };
};

export { useComposerStash };
