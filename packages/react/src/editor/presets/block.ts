import type { Extensions } from "@tiptap/core";

import { createTaskItem } from "../features/task-list/view";
import type { EditorTaskCheckbox } from "../features/task-list/view";
import { blockExtensions, blockSchema, taskItemSchema } from "../schema/block";

interface BlockEditorPresetOptions {
  extensions?: Extensions;
  /** Draws task item checkboxes. Defaults to an unstyled Base UI checkbox. */
  taskCheckbox?: EditorTaskCheckbox;
}

/** Native text, list, quote, code, and divider blocks with undo/redo. */
const createBlockEditorExtensions = ({
  extensions = [],
  taskCheckbox,
}: BlockEditorPresetOptions = {}): Extensions => [
  blockSchema.configure({
    dropcursor: { width: 2, color: false, class: "editor-dropcursor" },
    undoRedo: {},
  }),
  ...blockExtensions.map((extension) =>
    extension === taskItemSchema ? createTaskItem(taskCheckbox) : extension
  ),
  ...extensions,
];

export { createBlockEditorExtensions };

export type { BlockEditorPresetOptions };

export type {
  EditorTaskCheckbox,
  EditorTaskCheckboxProps,
} from "../features/task-list/view";
