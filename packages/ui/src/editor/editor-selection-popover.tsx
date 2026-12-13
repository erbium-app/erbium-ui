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

const EditorSelectionPreview = ({
  children,
}: {
  children: React.ReactNode;
}) => (
  <EditorSelectionPopoverPrimitive.Preview>
    <span
      data-slot="editor-selection-preview"
      className="bg-primary/10 text-primary underline decoration-primary/30 underline-offset-4"
    >
      {children}
    </span>
  </EditorSelectionPopoverPrimitive.Preview>
);

export { EditorSelectionPreview };
