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

export { EditorContext, useEditorInstance };
