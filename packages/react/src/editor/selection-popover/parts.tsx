import { SelectionPopoverRoot } from "../../selection-popover/parts";
import type { SelectionPopoverRootProps } from "../../selection-popover/parts";
import { useEditorInstance } from "../context";
import { useEditorSelectionSource } from "./source";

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

  return <SelectionPopoverRoot {...props} source={source} />;
};

export { EditorSelectionPopoverRoot };

export type { EditorSelectionPopoverRootProps };
