import type { Extensions } from "@tiptap/core";

import { blockExtensions, blockSchema } from "../schema/block";

interface BlockEditorPresetOptions {
  extensions?: Extensions;
}

/** Native text, list, quote, code, and divider blocks with undo/redo. */
const createBlockEditorExtensions = ({
  extensions = [],
}: BlockEditorPresetOptions = {}): Extensions => [
  blockSchema.configure({
    dropcursor: { width: 2, color: false, class: "editor-dropcursor" },
    undoRedo: {},
  }),
  ...blockExtensions,
  ...extensions,
];

export { createBlockEditorExtensions };

export type { BlockEditorPresetOptions };
