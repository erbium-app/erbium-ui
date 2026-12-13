import { posToDOMRect } from "@tiptap/core";
import type { Editor } from "@tiptap/core";
import { NodeSelection, Plugin, TextSelection } from "@tiptap/pm/state";
import type { PluginKey, Selection, Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

import { mapEditorRange } from "#editor/map-range";
import { createSelectionAnchor } from "#selection-popover/core";
import type { SelectionAnchor } from "#selection-popover/core";

interface EditorSelectionTarget {
  /** The original text or node selection, updated through edits. */
  selection: Selection;
  /** A virtual anchor for the held range, independent of the live caret. */
  anchor: SelectionAnchor;
  /** Read again after an await. Null once the range or its session is gone. */
  getSelection: () => Selection | null;
}

/** A Base UI anchor for the current selection or a provider's saved thread.
 * Resolve against the current document on each read without moving the caret. */
const createEditorSelectionAnchor = (
  editor: Editor,
  read: () => Selection | null = () => editor.state.selection
): SelectionAnchor =>
  createSelectionAnchor(() => {
    if (editor.isDestroyed) {
      return [];
    }

    const selection = read();

    if (!selection || selection.$from.doc !== editor.state.doc) {
      return [];
    }

    const { view } = editor;

    const selected =
      selection instanceof NodeSelection ? view.nodeDOM(selection.from) : null;

    return selected instanceof Element
      ? [selected.getBoundingClientRect()]
      : [posToDOMRect(view, selection.from, selection.to)];
  }, editor.view.dom);

const mapSelection = (selection: Selection, tr: Transaction) => {
  const range = mapEditorRange(selection, tr.mapping);

  if (!range) {
    return null;
  }

  if (!(selection instanceof TextSelection)) {
    // oxlint-disable-next-line unicorn/no-array-method-this-argument -- ProseMirror maps the selection against the new document and mapping.
    const mapped = selection.map(tr.doc, tr.mapping);

    return mapped.constructor === selection.constructor && !mapped.empty
      ? mapped
      : null;
  }

  const from = tr.doc.resolve(range.from);
  const to = tr.doc.resolve(range.to);

  const mapped =
    selection.anchor > selection.head
      ? TextSelection.between(to, from)
      : TextSelection.between(from, to);

  return mapped instanceof TextSelection && !mapped.empty ? mapped : null;
};

// One plugin owns both the transient highlight and the target read by the
// composer. No draft marks or comment bodies enter document history.
const createHeldPlugin = (
  editor: Editor,
  key: PluginKey<EditorSelectionTarget | null>
) => {
  // A reader belongs to one hold. A late save cannot target the next draft.
  const createReader = () => {
    const read = (): Selection | null => {
      const current = editor.isDestroyed ? null : key.getState(editor.state);

      return current?.getSelection === read ? current.selection : null;
    };

    return read;
  };

  const targetFor = (
    selection: Selection | null,
    getSelection: EditorSelectionTarget["getSelection"]
  ) => {
    if (!selection || selection.empty) {
      return null;
    }

    return {
      selection,
      getSelection,
      anchor: createEditorSelectionAnchor(editor, getSelection),
    };
  };

  return new Plugin<EditorSelectionTarget | null>({
    key,
    state: {
      init: () => null,
      apply: (tr, previous) => {
        const meta: unknown = tr.getMeta(key);

        if (meta === "release") {
          return null;
        }

        if (meta === "hold") {
          return targetFor(tr.selection, createReader());
        }

        return previous && tr.docChanged
          ? targetFor(
              mapSelection(previous.selection, tr),
              previous.getSelection
            )
          : previous;
      },
    },
    props: {
      decorations: (state) => {
        const target = key.getState(state);

        if (!target) {
          return null;
        }

        const { selection } = target;
        const attrs = { "data-selection-held": "" };

        const decoration =
          selection instanceof NodeSelection
            ? Decoration.node(selection.from, selection.to, attrs)
            : Decoration.inline(selection.from, selection.to, attrs);

        return DecorationSet.create(state.doc, [decoration]);
      },
    },
  });
};

export { createHeldPlugin, createEditorSelectionAnchor };

export type { EditorSelectionTarget };
