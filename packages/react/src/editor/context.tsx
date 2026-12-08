import type { Editor } from "@tiptap/core";
import { createContext, use } from "react";

import { missingContext } from "../internal/dom";

const EditorContext = createContext<{ editor: Editor | null } | null>(null);

/** The current instance, or null until a managed editor initializes. */
const useEditorInstance = (): Editor | null => {
  const context = use(EditorContext);

  if (!context) {
    return missingContext("Editor parts", "<Editor.Root>");
  }

  return context.editor;
};

export { EditorContext, useEditorInstance };
