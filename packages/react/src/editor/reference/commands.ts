import type { ChainedCommands } from "@tiptap/core";
import { closeHistory } from "@tiptap/pm/history";
import type { NodeType } from "@tiptap/pm/model";
import { Selection } from "@tiptap/pm/state";
import type { Transaction } from "@tiptap/pm/state";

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

// Whether the selection can take a reference where it starts.
const holdsReference = (tr: Transaction, type: NodeType) => {
  const { $from } = tr.selection;

  return $from.parent.contentMatchAt($from.index()).matchType(type) !== null;
};

// Moves the selection to the end of the draft, in a new paragraph if the last block takes no
// references, such as a code block.
const selectDraftEnd = (tr: Transaction, type: NodeType) => {
  tr.setSelection(Selection.atEnd(tr.doc));

  if (!holdsReference(tr, type)) {
    const paragraph = tr.doc.type.schema.nodes.paragraph?.create();

    if (paragraph) {
      tr.insert(tr.doc.content.size, paragraph);
      tr.setSelection(Selection.atEnd(tr.doc));
    }
  }
};

const isSpace = (text: string) => text === "" || /^\s$/u.test(text);

/**
 * Attaches resources to the draft as references at the caret, in order, as one Undo step, or at
 * the end of the draft when the caret cannot take one. A space separates them from the text
 * around them. Ones already in the draft are skipped; if none is new it changes nothing. It fails
 * if any reference is invalid.
 */
const attachEditorReferences = (
  references: readonly EditorReference[]
): EditorCommand => ({
  apply: (chain, editor) => {
    const type = editor.schema.nodes[referenceNodeName];

    const parsed = references.map((reference) =>
      readEditorReference(reference)
    );

    if (!type || parsed.some((reference) => reference === null)) {
      return unavailable(chain);
    }

    return chain.command(({ tr }) => {
      const keys = new Set(
        readEditorAttachments(tr.doc).map(editorReferenceKey)
      );

      const added = parsed.filter((reference) => {
        const key = reference ? editorReferenceKey(reference) : "";

        if (!reference || keys.has(key)) {
          return false;
        }

        keys.add(key);

        return true;
      });

      if (added.length === 0) {
        return true;
      }

      if (!holdsReference(tr, type)) {
        selectDraftEnd(tr, type);
      }

      if (!holdsReference(tr, type)) {
        return false;
      }

      closeHistory(tr);
      tr.setMeta(boundaryKey, true);

      const { $from } = tr.selection;

      const before = $from.parent.textBetween(
        Math.max($from.parentOffset - 1, 0),
        $from.parentOffset,
        "",
        "\uFFFC"
      );

      if (!isSpace(before)) {
        tr.insertText(" ");
      }

      for (const reference of added) {
        tr.replaceSelectionWith(type.create(reference));
        tr.insertText(" ");
      }

      return true;
    });
  },
});

/** Attaches a resource to the draft as a reference at the caret. Already there, it changes nothing. */
const attachEditorReference = (reference: EditorReference): EditorCommand =>
  attachEditorReferences([reference]);

/**
 * Detaches a resource: removes every reference to it, in its own Undo step, which restores each
 * where it was. References to other resources, including ones that share its label, are
 * untouched. The host's resource itself is not deleted.
 */
const detachEditorReference = (
  reference: Pick<EditorReference, "scope" | "id">
): EditorCommand => ({
  apply: (chain) =>
    chain.command(({ tr }) => {
      const key = editorReferenceKey(reference);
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

      if (ranges.length === 0) {
        return false;
      }

      closeHistory(tr);

      for (const position of ranges.toReversed()) {
        tr.delete(position, position + 1);
      }

      tr.setMeta(boundaryKey, true);

      return true;
    }),
});

export {
  attachEditorReference,
  attachEditorReferences,
  detachEditorReference,
  editorReferenceItem,
  insertEditorReference,
};
