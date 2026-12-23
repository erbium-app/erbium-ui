import { Extension } from "@tiptap/core";
import type { Editor, JSONContent } from "@tiptap/core";
import { closeHistory } from "@tiptap/pm/history";
import type { Node, Schema } from "@tiptap/pm/model";
import { Plugin, PluginKey, Selection } from "@tiptap/pm/state";
import type { EditorState, Transaction } from "@tiptap/pm/state";

import { isFollowTransaction, ownDraft } from "./follow";

/** How many sent prompts back the reader is, from 1 for the latest, or 0 on their own draft. */
const recallKey = new PluginKey<number>("composerRecall");

interface RecallOptions {
  /** Sent documents, oldest first. Read on each press, so it can grow. */
  history: () => readonly JSONContent[];
  /** Whether the draft holds nothing of the reader's, so recalling replaces nothing. */
  isEmpty: (state: EditorState) => boolean;
  /** Runs a change of the reader's draft with the host's references taken out around it. */
  detached: (editor: Editor, change: () => void) => void;
}

/** A stored document in the editor's schema, or `null` when the schema has changed. */
const readDocument = (schema: Schema, document: JSONContent) => {
  try {
    const doc = schema.nodeFromJSON(document);
    doc.check();

    return doc;
  } catch {
    return null;
  }
};

// The caret where moving further up or down has nothing left to reach.
const isAtEdge = ({ doc, selection }: EditorState) =>
  selection.empty &&
  (selection.from === Selection.atStart(doc).from ||
    selection.from === Selection.atEnd(doc).from);

const isModified = (event: KeyboardEvent) =>
  event.shiftKey || event.altKey || event.ctrlKey || event.metaKey;

/** Replaces the whole draft as its own Undo step, with the caret at its end. */
const replaceDraft = (tr: Transaction, doc: Node | null) => {
  closeHistory(tr);

  if (doc) {
    tr.replaceWith(0, tr.doc.content.size, doc.content);
  } else {
    tr.delete(0, tr.doc.content.size);
  }

  return tr.setSelection(Selection.atEnd(tr.doc)).scrollIntoView();
};

const recall = (
  editor: Editor,
  { history, isEmpty, detached }: RecallOptions,
  older: boolean
) => {
  const { state } = editor;
  const age = recallKey.getState(state) ?? 0;

  // Starting from an empty draft only, so recalling never costs unsent text.
  if (!isAtEdge(state) || (age === 0 && !(older && isEmpty(state)))) {
    return false;
  }

  const sent = history();
  const own = ownDraft(state);

  for (
    let next = older ? age + 1 : age - 1;
    next >= 0 && next <= sent.length;
    next += older ? 1 : -1
  ) {
    const document = next === 0 ? undefined : sent.at(-next);
    const doc = document ? readDocument(state.schema, document) : null;

    // The same prompt sent twice in a row is one stop.
    if (next === 0 || (doc && !doc.eq(own))) {
      detached(editor, () => {
        editor.view.dispatch(
          replaceDraft(editor.state.tr, doc).setMeta(recallKey, next)
        );
      });

      return true;
    }
  }

  return false;
};

/**
 * Recalls sent prompts with the arrow keys: Up in an empty draft brings the latest and then
 * earlier ones, and Down comes back to the empty draft. An edit makes the recalled prompt the
 * reader's own draft, where the arrows move the caret again.
 */
const createRecall = (options: RecallOptions) =>
  Extension.create({
    name: "composerRecall",
    // After an open suggestion menu, before the caret moves.
    priority: 1080,
    addProseMirrorPlugins() {
      const { editor } = this;

      return [
        new Plugin<number>({
          key: recallKey,
          state: {
            init: () => 0,
            apply(tr, age) {
              const next: unknown = tr.getMeta(recallKey);

              if (Number.isInteger(next)) {
                return Number(next);
              }

              // Following the host, as when a lightbox pages, is not an edit of the prompt.
              return tr.docChanged && !isFollowTransaction(tr) ? 0 : age;
            },
          },
          props: {
            handleKeyDown(view, event) {
              const older = event.key === "ArrowUp";

              if (!older && event.key !== "ArrowDown") {
                return false;
              }

              if (isModified(event) || event.isComposing || !view.editable) {
                return false;
              }

              return recall(editor, options, older);
            },
          },
        }),
      ];
    },
  });

/** Whether a transaction only browses sent prompts, which leaves the stored draft alone. */
const isRecallTransaction = (tr: Transaction) =>
  tr.getMeta(recallKey) !== undefined;

export { createRecall, isRecallTransaction, readDocument, replaceDraft };
