import type { Extensions } from "@tiptap/core";
import { Highlight } from "@tiptap/extension-highlight";
import { TaskList } from "@tiptap/extension-list";

import { blockStarterKit } from "#editor/schema/block";
import { createTaskItem } from "#editor/task-item/view.tsx";
import type { EditorTaskCheckbox } from "#editor/task-item/view.tsx";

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
  blockStarterKit.configure({
    dropcursor: { width: 2, color: false, class: "editor-dropcursor" },
    undoRedo: {},
  }),
  TaskList,
  createTaskItem(taskCheckbox),
  Highlight,
  ...extensions,
];

export { createBlockEditorExtensions };

export type { BlockEditorPresetOptions };

export type {
  EditorTaskCheckbox,
  EditorTaskCheckboxProps,
} from "#editor/task-item/view.tsx";
