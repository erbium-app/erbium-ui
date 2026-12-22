import { Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { useEffect } from "react";

import { useStableCallback } from "#internal/use-stable-callback";

import { useControls } from "./controls";

/** Handles a key pressed in the draft. Return `true` to keep it from the text and the browser. */
type ComposerKeyHandler = (event: KeyboardEvent) => boolean;

/**
 * The one place parts of a composer listen for keys. It comes after an open suggestion menu, the
 * submit key and an inline completion, and before recall and the caret. Handlers can come and go
 * without touching the draft or its history.
 */
const createComposerKeys = () => {
  const handlers = new Set<ComposerKeyHandler>();

  return {
    extension: Extension.create({
      name: "composerKeys",
      priority: 1085,
      addProseMirrorPlugins: () => [
        new Plugin({
          props: {
            handleKeyDown(view, event) {
              // Keys that an input method is still using are not shortcuts.
              if (view.composing || event.isComposing || !view.editable) {
                return false;
              }

              return [...handlers].some((handle) => handle(event));
            },
          },
        }),
      ],
    }),
    register: (handler: ComposerKeyHandler) => {
      handlers.add(handler);

      return () => {
        handlers.delete(handler);
      };
    },
  };
};

/**
 * Handles keys pressed in the draft, for a shortcut that belongs to the composer. Open menus,
 * the submit key and a completion take theirs first, and input methods keep every key. Parts are
 * asked in the order they mounted, until one returns `true`.
 */
const useComposerKeys = (handler: ComposerKeyHandler) => {
  const { registerKeys } = useControls();
  const handle = useStableCallback(handler);

  useEffect(() => registerKeys(handle), [registerKeys, handle]);
};

export { createComposerKeys, useComposerKeys };

export type { ComposerKeyHandler };
