import { getMarkRange, isTextSelection } from "@tiptap/core";
import type { EditorState } from "@tiptap/pm/state";

/**
 * Whether the selection is one a selection popover acts on: text with content outside code, a
 * selected node, or a caret inside a link so the link can be edited.
 */
const isSelectionActionable = ({ selection, doc, schema }: EditorState) => {
  if (selection.empty) {
    return (
      schema.marks.link !== undefined &&
      isTextSelection(selection) &&
      getMarkRange(selection.$from, schema.marks.link) !== undefined
    );
  }

  if (!isTextSelection(selection)) {
    return true;
  }

  if (selection.$from.parent.type.spec.code === true) {
    return false;
  }

  return doc.textBetween(selection.from, selection.to).length > 0;
};

export { isSelectionActionable };
