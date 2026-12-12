import { useEditorState } from "@tiptap/react";

import { useEditorInstance } from "#editor/context";

import { selectionType } from "./range";

/** The top-level block type, "mixed" for different types, or null without a block. */
const useEditorBlockType = () =>
  useEditorState({
    editor: useEditorInstance(),
    selector: ({ editor }) =>
      editor ? selectionType(editor.state.selection) : null,
  });

export { useEditorBlockType };
