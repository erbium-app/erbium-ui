import { EditorSelectionPopover as EditorSelectionPopoverPrimitive } from "@erbium-ui/react/editor";
import type { EditorSelectionPopoverRootProps } from "@erbium-ui/react/editor";

/**
 * A selection popover that follows the editor's selection. Fill it with `SelectionPopoverToolbar`
 * and `SelectionPopoverPanel`.
 */
const EditorSelectionPopover = (props: EditorSelectionPopoverRootProps) => (
  <EditorSelectionPopoverPrimitive.Root {...props} />
);

export { EditorSelectionPopover };
