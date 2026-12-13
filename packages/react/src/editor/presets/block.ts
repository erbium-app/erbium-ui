import type { Extensions } from "@tiptap/core";
import type { ComponentType } from "react";

import { blockSelection } from "#editor/block-menu/selection";
import { createCodeBlock } from "#editor/code-block/view";
import type { EditorCodeBlockProps } from "#editor/code-block/view";
import type { EditorClipboardOptions } from "#editor/markdown/clipboard";
import { createMarkdownClipboard } from "#editor/markdown/clipboard";
import { blockStarterKit, createBlockSchema } from "#editor/schema/block";
import { createTaskItem } from "#editor/task-item/view";
import type { EditorTaskCheckbox } from "#editor/task-item/view";

interface BlockEditorPresetOptions {
  clipboard?: EditorClipboardOptions;
  extensions?: Extensions;
  /** Enable explicit whole-block selection and shortcuts on pages. */
  selectBlocks?: boolean;
  /** Optional frame around the editable pre/code pair. */
  codeBlock?: ComponentType<EditorCodeBlockProps>;
  /** Draws task item checkboxes. Defaults to an unstyled Base UI checkbox. */
  taskCheckbox?: EditorTaskCheckbox;
}

/** The block schema with undo/redo, a drop cursor, and task items drawn with a checkbox. */
const createBlockEditorExtensions = ({
  clipboard,
  codeBlock,
  selectBlocks = false,
  extensions = [],
  taskCheckbox,
}: BlockEditorPresetOptions = {}): Extensions => [
  ...createBlockSchema(
    blockStarterKit.configure({
      codeBlock: codeBlock ? false : {},
      dropcursor: { width: 2, color: false, class: "editor-dropcursor" },
      undoRedo: {},
    }),
    createTaskItem(taskCheckbox)
  ),
  ...(codeBlock ? [createCodeBlock(codeBlock)] : []),
  ...(selectBlocks ? [blockSelection] : []),
  createMarkdownClipboard(clipboard, extensions),
  ...extensions,
];

export { createBlockEditorExtensions };

export { createTaskItem } from "#editor/task-item/view";

export type { BlockEditorPresetOptions };

export type { EditorCodeBlockProps } from "#editor/code-block/view";

export type {
  EditorTaskCheckbox,
  EditorTaskCheckboxProps,
} from "#editor/task-item/view";
