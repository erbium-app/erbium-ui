import type { JSONContent } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";

import { referenceKey as editorReferenceKey } from "#reference-preview/core";
import type { ReferencePreviewItem as EditorReference } from "#reference-preview/core";

/** A live document or its JSON. */
type EditorReferenceDocument = ProseMirrorNode | JSONContent;

/** Shown when a stored label is missing or unusable. */
const fallbackLabel = "Reference";

const MAX_IDENTITY = 256;
const MAX_LABEL = 120;

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

// Controls, format characters (invisible spaces, bidi marks, embeddings and isolates that could
// reorder surrounding prose) and line or paragraph separators. The zero width non-joiner and
// joiner stay, since Persian words and emoji sequences need them.
const unsafe = /(?![\u200C\u200D])[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

// Attributes come from stored or received JSON: these guards are the boundary.

const isText = (value: unknown): value is string => typeof value === "string";

const isIdentity = (value: unknown): value is string =>
  isText(value) &&
  value.length > 0 &&
  value.length <= MAX_IDENTITY &&
  value.replaceAll(unsafe, "") === value;

const isObject = (value: unknown): value is object =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const safeLabel = (value: string | undefined) => {
  // Cut by grapheme, so an emoji at the limit is not split into half a surrogate pair.
  const label = Array.from(
    graphemes.segment((value ?? "").replaceAll(unsafe, "").trim()),
    ({ segment }) => segment
  )
    .slice(0, MAX_LABEL)
    .join("");

  return label === "" ? fallbackLabel : label;
};

// oxlint-disable-next-line anti-slop/no-object-parameters -- reads one field of untrusted attributes at the parsing boundary.
const readText = (value: object, name: keyof EditorReference) => {
  const field: unknown = Object.getOwnPropertyDescriptor(value, name)?.value;

  return isText(field) ? field : undefined;
};

/**
 * Reads a reference from untrusted attributes. Returns `null` unless scope, id and kind are
 * non-empty strings without control characters. The label falls back to a safe default.
 */
// oxlint-disable-next-line anti-slop/no-unknown-parameters -- this parses stored or received attributes, the boundary where references enter.
const readEditorReference = (value: unknown): EditorReference | null => {
  if (!isObject(value)) {
    return null;
  }

  const scope = readText(value, "scope");
  const id = readText(value, "id");
  const kind = readText(value, "kind");
  const label = readText(value, "label");

  if (!(isIdentity(scope) && isIdentity(id) && isIdentity(kind))) {
    return null;
  }

  return {
    scope,
    id,
    kind,
    label: safeLabel(label),
  };
};

/** The text a reference becomes when it leaves the editor. */
const editorReferenceText = (label: string | undefined) =>
  `@${safeLabel(label)}`;

const referenceNodeName = "reference";

const visit = (node: JSONContent, enter: (node: JSONContent) => void) => {
  enter(node);

  for (const child of node.content ?? []) {
    visit(child, enter);
  }
};

// A live node, even from another copy of ProseMirror. JSON has no `nodeSize`.
// JSON can carry any field name, so only a callable `descendants` marks a live node.
const isLiveNode = (doc: EditorReferenceDocument): doc is ProseMirrorNode =>
  typeof doc.descendants === "function";

/** The attributes of every reference node, in document order. */
const occurrences = (doc: EditorReferenceDocument) => {
  const found: unknown[] = [];

  if (isLiveNode(doc)) {
    doc.descendants((node) => {
      if (node.type.name === referenceNodeName) {
        found.push(node.attrs);
      }
    });
  } else {
    visit(doc, (node) => {
      if (node.type === referenceNodeName) {
        found.push(node.attrs);
      }
    });
  }

  return found;
};

/** Every valid reference in the document, in order, repeats included. */
const readEditorReferences = (doc: EditorReferenceDocument) =>
  occurrences(doc).flatMap((attrs) => readEditorReference(attrs) ?? []);

/** The resources attached to the draft, in their attachment order, without duplicates. */
const readEditorAttachments = (
  doc: EditorReferenceDocument
): EditorReference[] => {
  const stored: unknown = doc.attrs?.attachments;
  const seen = new Set<string>();

  return (Array.isArray(stored) ? stored : []).flatMap((value) => {
    const reference = readEditorReference(value);

    if (reference === null || seen.has(editorReferenceKey(reference))) {
      return [];
    }

    seen.add(editorReferenceKey(reference));

    return [reference];
  });
};

/**
 * Prepares stored or received JSON before it becomes a draft. A reference that is malformed or
 * that `accept` rejects becomes its readable text, keeping its marks; rejected attachments are
 * dropped. Check scope, kind, version and current permissions in `accept`.
 */
const restoreEditorReferences = (
  doc: JSONContent,
  accept: (reference: EditorReference) => boolean
): JSONContent => {
  const restore = (node: JSONContent): JSONContent => {
    if (node.type === referenceNodeName) {
      const reference = readEditorReference(node.attrs);

      if (reference !== null && accept(reference)) {
        return { ...node, attrs: { ...reference } };
      }

      return {
        type: "text",
        text: editorReferenceText(
          isText(node.attrs?.label) ? node.attrs.label : undefined
        ),
        ...(node.marks && { marks: node.marks }),
      };
    }

    return node.content
      ? { ...node, content: node.content.map(restore) }
      : node;
  };

  const restored = restore(doc);

  if (doc.type !== "doc") {
    return restored;
  }

  return {
    ...restored,
    attrs: {
      ...doc.attrs,
      attachments: readEditorAttachments(doc).filter((reference) =>
        accept(reference)
      ),
    },
  };
};

export {
  editorReferenceText,
  fallbackLabel,
  occurrences,
  readEditorAttachments,
  readEditorReference,
  readEditorReferences,
  referenceNodeName,
  restoreEditorReferences,
};

export type { EditorReferenceDocument };

export { referenceKey as editorReferenceKey } from "#reference-preview/core";

export type { ReferencePreviewItem as EditorReference } from "#reference-preview/core";
