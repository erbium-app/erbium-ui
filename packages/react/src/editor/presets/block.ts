import type { Extensions } from "@tiptap/core";

import { blockSchema } from "../schema/block";

interface BlockEditorPresetOptions {
  extensions?: Extensions;
}

/** Paragraphs, headings, bold, and undo/redo for a local block document. */
const createBlockEditorExtensions = ({
  extensions = [],
}: BlockEditorPresetOptions = {}): Extensions => [
  blockSchema.configure({
    dropcursor: { width: 2, color: false, class: "editor-dropcursor" },
    undoRedo: {},
  }),
  ...extensions,
];

export { createBlockEditorExtensions };

export type { BlockEditorPresetOptions };
