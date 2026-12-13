import type { JSONContent } from "@tiptap/core";

import { createMarkdownSerializer } from "#editor/markdown/core";

import {
  editorReferenceKey,
  editorReferenceText,
  fallbackLabel,
  occurrences,
  readEditorAttachments,
  readEditorReference,
} from "./core";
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

// A per-load marker the serializer writes for each reference. Typed text cannot contain it
// without guessing the random part.
// `getRandomValues` also works outside secure contexts, unlike `randomUUID`.
const nonce = Array.from(
  globalThis.crypto.getRandomValues(new Uint32Array(4)),
  (part) => part.toString(36)
).join("");

const marker = `\uE000${nonce}\uE001`;

let serialize: ((doc: JSONContent) => string) | undefined;

/**
 * Projects a captured draft for an agent. Text keeps its Markdown, including marks around
 * references, and each mention becomes a key into a deduplicated manifest. Resolve every entry to
 * an authorized input before sending; send nothing if one fails. Throws if the document cannot be
 * projected faithfully.
 */
const projectEditorReferences = (
  doc: JSONContent
): EditorReferenceProjection => {
  serialize ??= createMarkdownSerializer([projectionNode(marker)]);

  const attached = new Map(
    readEditorAttachments(doc).map((reference) => [
      editorReferenceKey(reference),
      reference,
    ])
  );

  const mentions: (EditorReference | null)[] = occurrences(doc).map((attrs) =>
    readEditorReference(attrs)
  );

  const markdown = serialize(doc);

  const pieces = markdown.split(marker);

  if (pieces.length !== mentions.length + 1) {
    throw new Error("The draft's references could not be projected in order.");
  }

  const manifest = new Map<string, EditorReferenceManifestEntry>();
  const parts: EditorReferencePart[] = [];

  const entryFor = (reference: EditorReference, mentioned: boolean) => {
    const id = editorReferenceKey(reference);
    let entry = manifest.get(id);

    if (!entry) {
      entry = {
        ...(attached.get(id) ?? reference),
        key: `r${manifest.size + 1}`,
        mentioned,
        attached: attached.has(id),
      };
      manifest.set(id, entry);
    }

    return entry;
  };

  const pushText = (text: string) => {
    if (text) {
      parts.push({ type: "text", text });
    }
  };

  for (const [index, piece] of pieces.entries()) {
    pushText(piece);

    const reference = mentions[index];

    if (reference) {
      parts.push({ type: "reference", key: entryFor(reference, true).key });
    } else if (index < mentions.length) {
      // A malformed atom keeps its place as readable text and never reaches the manifest.
      pushText(editorReferenceText(fallbackLabel));
    }
  }

  for (const reference of attached.values()) {
    entryFor(reference, false);
  }

  return { parts, references: [...manifest.values()] };
};

export { projectEditorReferences };

export type {
  EditorReferenceManifestEntry,
  EditorReferencePart,
  EditorReferenceProjection,
};
