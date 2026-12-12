import type { Editor } from "@tiptap/core";
import { createContext, use } from "react";

import { missingContext } from "#internal/dom";

// A null instance means the root is mounted and the editor is still initializing.
const EditorContext = createContext<Editor | null | undefined>(undefined);

// Tiptap renders node views through React portals under Editor.Content.
const EditorReadOnlyContext = createContext<boolean | undefined>(undefined);

const useEditorReadOnly = (editor: Editor | null) =>
  use(EditorReadOnlyContext) ?? editor?.isEditable !== true;

/** The current instance, or null until the editor is ready. */
const useEditorInstance = (): Editor | null => {
  const editor = use(EditorContext);

  return editor === undefined
    ? missingContext("Editor parts", "<Editor.Root>")
    : editor;
};

export {
  EditorContext,
  EditorReadOnlyContext,
  useEditorInstance,
  useEditorReadOnly,
};
