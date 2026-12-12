import { cn } from "#lib/utils";

import { buttonVariants } from "./button";

/*
 * Class names shared by the editor parts. Editor controls are Base UI parts with editor
 * behavior, so they take these names instead of rendering the matching Erbium component.
 */

/** An icon button in an editor toolbar, pressed while its command is active. */
const editorToolbarButtonClassName = cn(
  buttonVariants({ size: "icon", variant: "ghost" }),
  "data-pressed:bg-accent data-pressed:text-accent-foreground"
);

const editorMenuPopupClassName =
  "relative z-50 max-h-60 min-w-44 overflow-y-auto overscroll-contain rounded-lg surface-overlay p-1 text-foreground";

export { editorMenuPopupClassName, editorToolbarButtonClassName };
