import {
  Editor as EditorPrimitive,
  EditorToolbar as EditorToolbarPrimitive,
} from "@erbium-ui/react/editor";
import type {
  EditorContentProps,
  EditorRootProps,
  EditorToolbarButtonProps,
} from "@erbium-ui/react/editor";
import { createBlockEditorExtensions } from "@erbium-ui/react/editor/presets/block";
import type { BlockEditorPresetOptions } from "@erbium-ui/react/editor/presets/block";
import type { ComponentProps } from "react";

import { buttonVariants } from "../classes/button";
import { Checkbox } from "../components/checkbox";
import { cn } from "../lib/utils";

/** The block preset, drawing to-do items with Erbium's Checkbox. */
const createEditorExtensions = (options: BlockEditorPresetOptions = {}) =>
  createBlockEditorExtensions({ taskCheckbox: Checkbox, ...options });

/** Owns or wraps the Tiptap instance. Supplies no surface; the consumer frames it. */
const Editor = (props: EditorRootProps) => (
  <EditorPrimitive.Root data-slot="editor" {...props} />
);

// A dropped node can have a logical selection with no painted highlight.
const hiddenSelectionClassName =
  "[&_.ProseMirror-hideselection_*::selection]:bg-transparent [&_.ProseMirror-hideselection_*::selection]:text-foreground";

/** The editing surface with document typography for every block in the preset. */
const EditorContent = ({ className, ...props }: EditorContentProps) => (
  <EditorPrimitive.Content
    data-slot="editor-content"
    className={cn(
      "relative text-foreground [&_.editor-dropcursor]:bg-ring [&_.tiptap]:outline-none [&_.tiptap:focus-visible]:ring-2 [&_.tiptap:focus-visible]:ring-ring",
      "[&_h1]:text-display [&_h2]:text-title [&_h3]:text-subtitle [&_p+p]:mt-2",
      "[&_.tiptap_:is(ul,ol)]:ps-6 [&_.tiptap_blockquote]:border-s-2 [&_.tiptap_blockquote]:border-border [&_.tiptap_blockquote]:ps-4 [&_.tiptap_hr]:my-4 [&_.tiptap_hr]:border-border [&_.tiptap_ol]:list-decimal [&_.tiptap_ul]:list-disc",
      "[&_.tiptap_:not(pre)>code]:rounded-sm [&_.tiptap_:not(pre)>code]:bg-muted [&_.tiptap_:not(pre)>code]:px-1 [&_.tiptap_pre]:overflow-x-auto [&_.tiptap_pre]:rounded-md [&_.tiptap_pre]:bg-muted [&_.tiptap_pre]:p-3",
      "[&_.tiptap_a]:text-link [&_.tiptap_a]:underline [&_.tiptap_a]:underline-offset-4 [&_.tiptap_mark]:rounded-xs [&_.tiptap_mark]:bg-warning-soft [&_.tiptap_mark]:text-warning-soft-foreground",
      // The checkbox sits on the first line of its task, however the text wraps.
      "**:data-[slot=task-item]:flex **:data-[slot=task-item]:items-start **:data-[slot=task-item]:gap-related **:data-[slot=task-item-checkbox]:flex **:data-[slot=task-item-checkbox]:h-lh **:data-[slot=task-item-checkbox]:items-center **:data-[slot=task-item-content]:min-w-0 **:data-[slot=task-item-content]:flex-1 [&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:ps-0",
      hiddenSelectionClassName,
      className
    )}
    {...props}
  />
);

/** A static toolbar with Base UI keyboard navigation. */
const EditorToolbar = ({
  className,
  ...props
}: ComponentProps<typeof EditorToolbarPrimitive.Root>) => (
  <EditorToolbarPrimitive.Root
    data-slot="editor-toolbar"
    className={cn("flex items-center gap-tight", className)}
    {...props}
  />
);

const EditorToolbarGroup = ({
  className,
  ...props
}: ComponentProps<typeof EditorToolbarPrimitive.Group>) => (
  <EditorToolbarPrimitive.Group
    data-slot="editor-toolbar-group"
    className={cn("flex items-center gap-tight", className)}
    {...props}
  />
);

const EditorToolbarSeparator = ({
  className,
  ...props
}: ComponentProps<typeof EditorToolbarPrimitive.Separator>) => (
  <EditorToolbarPrimitive.Separator
    data-slot="editor-toolbar-separator"
    className={cn("mx-0.5 h-4 w-px shrink-0 bg-border", className)}
    {...props}
  />
);

/** An icon button for a toolbar control, pressed while its command is active. */
const editorToolbarButtonClassName = cn(
  buttonVariants({ size: "icon-sm", variant: "ghost" }),
  "data-pressed:bg-accent data-pressed:text-accent-foreground"
);

/** Runs an editor command. Pressed while the command is active. */
const EditorToolbarButton = ({
  className,
  ...props
}: EditorToolbarButtonProps) => (
  <EditorToolbarPrimitive.Button
    data-slot="editor-toolbar-button"
    className={cn(editorToolbarButtonClassName, className)}
    {...props}
  />
);

export {
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbar,
  EditorToolbarButton,
  editorToolbarButtonClassName,
  EditorToolbarGroup,
  EditorToolbarSeparator,
};
