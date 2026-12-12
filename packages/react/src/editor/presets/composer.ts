import type { Extensions } from "@tiptap/core";
import { Document } from "@tiptap/extension-document";
import { HardBreak } from "@tiptap/extension-hard-break";
import { Paragraph } from "@tiptap/extension-paragraph";
import { Text } from "@tiptap/extension-text";
import { UndoRedo } from "@tiptap/extensions/undo-redo";

/** A multiline prompt with local history. The host owns submission and suggestions. */
const createComposerExtensions = (extensions: Extensions = []): Extensions => [
  Document,
  Paragraph,
  Text,
  HardBreak,
  UndoRedo,
  ...extensions,
];

export { createComposerExtensions };
