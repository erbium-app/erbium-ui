import { cn } from "../lib/utils";
import { buttonVariants } from "./button";

/*
 * Class names shared by the editor parts. Editor controls are Base UI parts with editor
 * behavior, so they take these names instead of rendering the matching Erbium component.
 */

/** An icon button in an editor toolbar, pressed while its command is active. */
const editorToolbarButtonClassName = cn(
  buttonVariants({ size: "icon-sm", variant: "ghost" }),
  "data-pressed:bg-accent data-pressed:text-accent-foreground"
);

export { editorToolbarButtonClassName };
