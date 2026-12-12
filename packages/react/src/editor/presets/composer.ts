import type { Extensions } from "@tiptap/core";

import { markdownClipboard } from "#editor/markdown/clipboard";
import { blockStarterKit, createBlockSchema } from "#editor/schema/block";

export { serializeMarkdown } from "#editor/markdown/core";

/** Markdown prompts share the page dialect without its React views or drop cursor. */
const createComposerExtensions = (extensions: Extensions = []): Extensions => [
  ...createBlockSchema(blockStarterKit.configure({ undoRedo: {} })),
  markdownClipboard,
  ...extensions,
];

export { createComposerExtensions };
