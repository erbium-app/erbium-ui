import type { Extensions, JSONContent } from "@tiptap/core";

import { createMarkdownSerializer } from "#editor/markdown/core";
import { createRandomId } from "#internal/random-id";

import { editorReferenceKey, occurrences, readEditorReference } from "./core";
import type { EditorReference } from "./core";
import { projectionNode } from "./node";

type EditorReferencePart =
  | { type: "text"; text: string }
  | { type: "reference"; key: string };

interface EditorReferenceManifestEntry extends EditorReference {
  /** The projection's key for this resource, such as `"r1"`. */
  key: string;
}

interface EditorReferenceProjection {
  /** Markdown text and references in reading order. Repeated mentions repeat their key. */
  parts: EditorReferencePart[];
  /** One entry per resource, in the order the text first mentions it. */
  references: EditorReferenceManifestEntry[];
}

// Build lazily so loading the editor during server rendering needs no randomness.
// Custom nodes use the same Markdown renderers as the clipboard.
const createWriter = (extensions: Extensions) => {
  const marker = `\uE000${createRandomId()}\uE001`;

  return {
    marker,
    serialize: createMarkdownSerializer([
      ...extensions,
      projectionNode(marker),
    ]),
  };
};

const defaults: Extensions = [];
const writers = new WeakMap<Extensions, ReturnType<typeof createWriter>>();

/**
 * Projects a captured draft for an agent. Text keeps its Markdown, including marks around
 * references, and each mention becomes a key into a deduplicated manifest. Resolve every entry to
 * an authorized input before sending; send nothing if one fails. Throws if the document cannot be
 * projected faithfully.
 */
const projectEditorReferences = (
  doc: JSONContent,
  extensions: Extensions = defaults
): EditorReferenceProjection => {
  const schema = extensions.length ? extensions : defaults;
  let writer = writers.get(schema);

  if (!writer) {
    writer = createWriter(schema);
    writers.set(schema, writer);
  }

  const { serialize, marker } = writer;

  const mentions = occurrences(doc);
  const pieces = serialize(doc).split(marker);

  if (pieces.length !== mentions.length + 1) {
    throw new Error("The draft's references could not be projected in order.");
  }

  const manifest = new Map<string, EditorReferenceManifestEntry>();
  const parts: EditorReferencePart[] = [];

  const register = (reference: EditorReference | null) => {
    if (!reference) {
      throw new Error("Invalid draft reference.");
    }

    const id = editorReferenceKey(reference);
    const previous = manifest.get(id);

    if (previous && previous.kind !== reference.kind) {
      throw new Error("Conflicting kinds for the same draft reference.");
    }

    if (previous) {
      return previous.key;
    }

    const key = `r${manifest.size + 1}`;
    manifest.set(id, { ...reference, key });

    return key;
  };

  for (const [index, piece] of pieces.entries()) {
    if (piece) {
      parts.push({ type: "text", text: piece });
    }

    if (index < mentions.length) {
      const key = register(readEditorReference(mentions[index]));
      parts.push({ type: "reference", key });
    }
  }

  return { parts, references: [...manifest.values()] };
};

export { projectEditorReferences };

export type {
  EditorReferenceManifestEntry,
  EditorReferencePart,
  EditorReferenceProjection,
};
