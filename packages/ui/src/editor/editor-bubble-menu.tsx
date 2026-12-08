import { EditorBubbleMenu as EditorBubbleMenuPrimitive } from "@erbium-ui/react/editor";
import type { EditorBubbleMenuRootProps } from "@erbium-ui/react/editor";

import { cn } from "../lib/utils";

/** A floating toolbar at the text selection, or at a caret inside a link. */
const EditorBubbleMenu = ({
  className,
  ...props
}: EditorBubbleMenuRootProps) => (
  <EditorBubbleMenuPrimitive.Root
    data-slot="editor-bubble-menu"
    data-not-typeset=""
    className={cn(
      "relative z-50 flex w-fit items-center gap-tight rounded-lg surface-overlay p-0.5 text-foreground",
      className
    )}
    {...props}
  />
);

export { EditorBubbleMenu };
