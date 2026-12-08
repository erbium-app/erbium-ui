import { Editor } from "@erbium-ui/react/editor";
import type { EditorSelectionToolbarProps } from "@erbium-ui/react/editor";

import { cn } from "../lib/utils";

/** A floating toolbar at the text selection, or at a caret inside a link. */
const EditorSelectionToolbar = ({
  className,
  ...props
}: EditorSelectionToolbarProps) => (
  <Editor.SelectionToolbar
    data-slot="editor-selection-toolbar"
    className={cn(
      "relative z-50 flex w-fit items-center gap-tight rounded-lg surface-overlay p-0.5 text-foreground",
      className
    )}
    {...props}
  />
);

export { EditorSelectionToolbar };
