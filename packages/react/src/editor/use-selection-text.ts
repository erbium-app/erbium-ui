import { useEditorState } from "@tiptap/react";

import { useEditorInstance } from "./context";

/** Readable text inside the current selection. A caret never implies the whole page. */
const useEditorSelectionText = () =>
  useEditorState({
    editor: useEditorInstance(),
    selector: ({ editor }) => {
      if (!editor || editor.state.selection.empty) {
        return "";
      }

      const { doc, selection } = editor.state;

      return doc.textBetween(selection.from, selection.to, "\n", "\n");
    },
  }) ?? "";

export { useEditorSelectionText };
