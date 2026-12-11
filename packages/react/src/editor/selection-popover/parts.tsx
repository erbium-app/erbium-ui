import { useEditorInstance } from "#editor/context";
import {
  SelectionPopoverContainerContext,
  SelectionPopoverRoot,
} from "#selection-popover/parts.tsx";
import type { SelectionPopoverRootProps } from "#selection-popover/parts.tsx";

import { useEditorSelectionSource } from "./source";

// Tiptap's EditorContent owns the editor's parent and moves all of its children when it mounts and
// unmounts, which would carry an open view away from React. Views render beside EditorContent.
const besideEditorContent = (content: Element) =>
  content.parentElement?.parentElement ?? null;

type EditorSelectionPopoverRootProps = Omit<
  SelectionPopoverRootProps,
  "source"
>;

/**
 * A selection popover that follows the editor's selection. Compose its views with the
 * `SelectionPopover` parts.
 */
const EditorSelectionPopoverRoot = (props: EditorSelectionPopoverRootProps) => {
  const editor = useEditorInstance();
  const source = useEditorSelectionSource(editor);

  return (
    <SelectionPopoverContainerContext value={besideEditorContent}>
      <SelectionPopoverRoot {...props} source={source} />
    </SelectionPopoverContainerContext>
  );
};

export { EditorSelectionPopoverRoot };

export type { EditorSelectionPopoverRootProps };
