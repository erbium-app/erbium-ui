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
  /** Whether the text mentions it. An unmentioned attachment is still part of the draft. */
  mentioned: boolean;
  /** Whether it is attached to the draft rather than taken from host context. */
  attached: boolean;
}

interface EditorReferenceProjection {
  /** Markdown text and references in reading order. Repeated mentions repeat their key. */
  parts: EditorReferencePart[];
  /** One entry per resource: mentions in first-mention order, then unmentioned attachments. */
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

  const attachments: unknown = doc.attrs?.attachments ?? [];

  if (!Array.isArray(attachments)) {
    throw new TypeError("Invalid draft attachments.");
  }

  const mentions = occurrences(doc);
  const pieces = serialize(doc).split(marker);

  if (pieces.length !== mentions.length + 1) {
    throw new Error("The draft's references could not be projected in order.");
  }

  const manifest = new Map<string, EditorReferenceManifestEntry>();
  const parts: EditorReferencePart[] = [];

  const register = (reference: EditorReference | null, attached: boolean) => {
    if (!reference) {
      throw new Error("Invalid draft reference.");
    }

    const id = editorReferenceKey(reference);
    const previous = manifest.get(id);

    if (previous && previous.kind !== reference.kind) {
      throw new Error("Conflicting kinds for the same draft reference.");
    }

    if (previous) {
      // Prefer the attachment's current label over a stored mention fallback.
      if (attached && !previous.attached) {
        previous.attached = true;
        previous.label = reference.label;
      }

      return previous.key;
    }

    const key = `r${manifest.size + 1}`;
    manifest.set(id, { ...reference, key, mentioned: !attached, attached });

    return key;
  };

  for (const [index, piece] of pieces.entries()) {
    if (piece) {
      parts.push({ type: "text", text: piece });
    }

    if (index < mentions.length) {
      const key = register(readEditorReference(mentions[index]), false);
      parts.push({ type: "reference", key });
    }
  }

  for (const attrs of attachments) {
    register(readEditorReference(attrs), true);
  }

  return { parts, references: [...manifest.values()] };
};

export { projectEditorReferences };

export type {
  EditorReferenceManifestEntry,
  EditorReferencePart,
  EditorReferenceProjection,
};
