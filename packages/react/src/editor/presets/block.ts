import type { Extensions } from "@tiptap/core";

import { markdownClipboard } from "#editor/markdown/clipboard";
import { blockStarterKit, createBlockSchema } from "#editor/schema/block";
import { createTaskItem } from "#editor/task-item/view";
import type { EditorTaskCheckbox } from "#editor/task-item/view";

interface BlockEditorPresetOptions {
  extensions?: Extensions;
  /** Draws task item checkboxes. Defaults to an unstyled Base UI checkbox. */
  taskCheckbox?: EditorTaskCheckbox;
}

/** The block schema with undo/redo, a drop cursor, and task items drawn with a checkbox. */
const createBlockEditorExtensions = ({
  extensions = [],
  taskCheckbox,
}: BlockEditorPresetOptions = {}): Extensions => [
  ...createBlockSchema(
    blockStarterKit.configure({
      dropcursor: { width: 2, color: false, class: "editor-dropcursor" },
      undoRedo: {},
    }),
    createTaskItem(taskCheckbox)
  ),
  markdownClipboard,
  ...extensions,
];

export { createBlockEditorExtensions };

export type { BlockEditorPresetOptions };

export type {
  EditorTaskCheckbox,
  EditorTaskCheckboxProps,
} from "#editor/task-item/view";
