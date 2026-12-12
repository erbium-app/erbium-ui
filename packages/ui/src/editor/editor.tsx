import {
  Editor as EditorPrimitive,
  EditorToolbar as EditorToolbarPrimitive,
} from "@erbium-ui/react/editor";
import type {
  EditorContentProps,
  EditorRootProps,
  EditorToolbarButtonProps,
} from "@erbium-ui/react/editor";
import {
  createBlockEditorExtensions,
  createTaskItem,
} from "@erbium-ui/react/editor/presets/block";
import type { BlockEditorPresetOptions } from "@erbium-ui/react/editor/presets/block";
import { createComposerExtensions as createPromptPreset } from "@erbium-ui/react/editor/presets/composer";
import type { ComposerPresetOptions } from "@erbium-ui/react/editor/presets/composer";

import { editorToolbarButtonClassName } from "#classes/editor";
import { Checkbox } from "#components/checkbox";
import { cn } from "#lib/utils";

export { useEditorInstance } from "@erbium-ui/react/editor";

export { serializeMarkdown } from "@erbium-ui/react/editor/markdown";

/** The block preset, drawing to-do items with Erbium's Checkbox. */
const createEditorExtensions = (options: BlockEditorPresetOptions = {}) =>
  createBlockEditorExtensions({ taskCheckbox: Checkbox, ...options });

/** Styled tasks in prompts without page controls or the block drop cursor. */
const createComposerExtensions = (
  options: Omit<ComposerPresetOptions, "taskItem"> = {}
) => createPromptPreset({ ...options, taskItem: createTaskItem(Checkbox) });

/** Owns or wraps the Tiptap instance. Supplies no surface; the consumer frames it. */
const Editor = (props: EditorRootProps) => (
  <EditorPrimitive.Root data-slot="editor" {...props} />
);

/** The editing surface. Its document takes Erbium's prose styles; `styles/editor.css` adds the rest. */
const EditorContent = ({ className, ...props }: EditorContentProps) => (
  <EditorPrimitive.Content
    data-slot="editor-content"
    className={cn("typeset", className)}
    {...props}
  />
);

/** Runs an editor command. Place it in a `Toolbar` or a `SelectionPopoverToolbar`. Pressed while the command is active. */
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
  createComposerExtensions,
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbarButton,
};
