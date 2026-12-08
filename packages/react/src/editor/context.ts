import type { Editor } from "@tiptap/core";
import { createContext, use } from "react";

import { missingContext } from "../internal/dom";

// A null instance means the root is mounted and the editor is still initializing.
const EditorContext = createContext<Editor | null | undefined>(undefined);

/** The current instance, or null until the editor is ready. */
const useEditorInstance = (): Editor | null => {
  const editor = use(EditorContext);

  return editor === undefined
    ? missingContext("Editor parts", "<Editor.Root>")
    : editor;
};

// Where popups inside a floating editor surface portal, such as the open bubble menu's element,
// so the surface stays open while they hold focus.
const EditorPortalContainerContext = createContext<HTMLElement | null>(null);

export { EditorPortalContainerContext, EditorContext, useEditorInstance };
