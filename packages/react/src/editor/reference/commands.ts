import type { ChainedCommands } from "@tiptap/core";
import { closeHistory } from "@tiptap/pm/history";

import type { EditorCommand } from "#editor/core";
import type { EditorSuggestionItem } from "#editor/suggestion/source";

import {
  editorReferenceKey,
  readEditorAttachments,
  readEditorReference,
  referenceNodeName,
} from "./core";
import type { EditorReference } from "./core";
import { boundaryKey } from "./node";

const unavailable = (chain: ChainedCommands) => chain.command(() => false);

/**
 * Inserts a reference at the selection, followed by a space unless one is already there, as its
 * own Undo step. Marks at the caret apply to it. Offer it from an `@` source as an item's
 * `command`.
 */
const insertEditorReference = (reference: EditorReference): EditorCommand => ({
  apply: (chain, editor) => {
    const type = editor.schema.nodes[referenceNodeName];
    const attrs = readEditorReference(reference);

    if (!type || !attrs) {
      return unavailable(chain);
    }

    return chain.command(({ tr }) => {
      if (
        !tr.selection.$from.parent
          .contentMatchAt(tr.selection.$from.index())
          .matchType(type)
      ) {
        return false;
      }

      // Undo returns to the typed query, and typing afterwards is a new step.
      closeHistory(tr);
      tr.setMeta(boundaryKey, true);
      tr.replaceSelectionWith(type.create(attrs));

      const { $from } = tr.selection;

      const next = $from.parent.textBetween(
        $from.parentOffset,
        Math.min($from.parentOffset + 1, $from.parent.content.size),
        "",
        "￼"
      );

      if (!/^\s/u.test(next)) {
        tr.insertText(" ");
      }

      return true;
    });
  },
});

/** An `@` suggestion row that inserts the reference. Its `id` is the reference's key. */
const editorReferenceItem = (
  reference: EditorReference,
  options: Partial<
    Pick<EditorSuggestionItem, "label" | "keywords" | "disabled">
  > = {}
): EditorSuggestionItem => ({
  id: editorReferenceKey(reference),
  label: options.label ?? reference.label,
  keywords: options.keywords,
  disabled: options.disabled,
  command: insertEditorReference(reference),
});

const setAttachments = (
  chain: ChainedCommands,
  update: (attachments: EditorReference[]) => EditorReference[] | null
) =>
  chain.command(({ tr }) => {
    if (!Object.hasOwn(tr.doc.attrs, "attachments")) {
      return false;
    }

    const current = readEditorAttachments(tr.doc);
    const next = update(current);

    if (!next) {
      return false;
    }

    if (next === current) {
      return true;
    }

    closeHistory(tr);
    tr.setDocAttribute("attachments", next);
    tr.setMeta(boundaryKey, true);

    return true;
  });

/** Attaches a resource to the draft, last in order. Already attached, it changes nothing. */
const attachEditorReference = (reference: EditorReference): EditorCommand => ({
  apply: (chain) =>
    setAttachments(chain, (attachments) => {
      const attrs = readEditorReference(reference);
      const key = attrs && editorReferenceKey(attrs);

      if (!attrs) {
        return null;
      }

      return attachments.some((item) => editorReferenceKey(item) === key)
        ? attachments
        : [...attachments, attrs];
    }),
});

/** Moves an attached resource to `index` in the attachment order. Mentions stay as they are. */
const moveEditorAttachment = (
  reference: Pick<EditorReference, "scope" | "id">,
  index: number
): EditorCommand => ({
  apply: (chain) =>
    setAttachments(chain, (attachments) => {
      const key = editorReferenceKey(reference);

      const from = attachments.findIndex(
        (item) => editorReferenceKey(item) === key
      );

      const moved = attachments[from];

      if (
        moved === undefined ||
        !Number.isInteger(index) ||
        index < 0 ||
        index >= attachments.length
      ) {
        return null;
      }

      return from === index
        ? attachments
        : attachments.toSpliced(from, 1).toSpliced(index, 0, moved);
    }),
});

/**
 * Removes an attached resource and every mention of it, in its own Undo step. One Undo restores
 * the attachment and each mention where it was. Mentions of other resources, including ones
 * that share its label, are untouched. The host's resource itself is not deleted.
 */
const detachEditorReference = (
  reference: Pick<EditorReference, "scope" | "id">
): EditorCommand => ({
  apply: (chain) =>
    chain.command(({ tr }) => {
      const key = editorReferenceKey(reference);
      const attachments = readEditorAttachments(tr.doc);

      const remaining = attachments.filter(
        (item) => editorReferenceKey(item) !== key
      );

      const ranges: number[] = [];

      tr.doc.descendants((node, position) => {
        const found =
          node.type.name === referenceNodeName
            ? readEditorReference(node.attrs)
            : null;

        if (found !== null && editorReferenceKey(found) === key) {
          ranges.push(position);
        }
      });

      if (remaining.length === attachments.length && ranges.length === 0) {
        return false;
      }

      closeHistory(tr);

      for (const position of ranges.toReversed()) {
        tr.delete(position, position + 1);
      }

      tr.setDocAttribute("attachments", remaining);
      tr.setMeta(boundaryKey, true);

      return true;
    }),
});

export {
  attachEditorReference,
  detachEditorReference,
  editorReferenceItem,
  insertEditorReference,
  moveEditorAttachment,
};
