import { Extension } from "@tiptap/core";
import {
  getNodeRangeDecorations,
  NodeRangeSelection,
} from "@tiptap/extension-node-range";
import { Plugin, Selection } from "@tiptap/pm/state";
import type { Transaction } from "@tiptap/pm/state";

import { applyBlockAction, getSelectedBlock } from "./core";
import type { EditorBlockAction } from "./core";

const selectBlock = (tr: Transaction, pos: number, extend: boolean) => {
  const { doc, selection } = tr;
  const node = doc.nodeAt(pos);

  if (!node || doc.resolve(pos).depth !== 0) {
    return false;
  }

  const anchor =
    extend && selection instanceof NodeRangeSelection
      ? selection.$anchor.index() - Number(selection.isBackwards)
      : doc.resolve(pos).index();

  const start = doc.resolve(0).posAtIndex(anchor);
  const end = doc.resolve(0).posAtIndex(anchor + 1);
  tr.setSelection(
    NodeRangeSelection.create(
      doc,
      pos < start ? end : start,
      pos < start ? pos : pos + node.nodeSize,
      0
    )
  );

  return true;
};

const blockSelection = Extension.create({
  name: "blockSelection",
  addKeyboardShortcuts() {
    const { editor } = this;

    const run = (change: (tr: Transaction) => boolean) => {
      if (!editor.isEditable || editor.view.composing) {
        return false;
      }

      const { tr } = editor.state;

      if (!change(tr)) {
        return false;
      }

      editor.view.dispatch(tr.scrollIntoView());

      return true;
    };

    const action = (name: EditorBlockAction) =>
      run(
        (tr) =>
          tr.selection instanceof NodeRangeSelection &&
          applyBlockAction(tr, name, true)
      );

    const extend = (down: boolean) =>
      run((tr) => {
        const { selection } = tr;

        if (!(selection instanceof NodeRangeSelection)) {
          return false;
        }

        const index =
          selection.$head.index() -
          Number(selection.isForwards) +
          (down ? 1 : -1);

        if (index >= 0 && index < tr.doc.childCount) {
          selectBlock(tr, tr.doc.resolve(0).posAtIndex(index), true);
        }

        return true;
      });

    return {
      "Mod-Shift-Space": () =>
        run((tr) => {
          const block = getSelectedBlock(tr);

          return block !== null && selectBlock(tr, block.pos, false);
        }),
      "Shift-ArrowUp": () => extend(false),
      "Shift-ArrowDown": () => extend(true),
      "Mod-Shift-ArrowUp": () => action("moveUp"),
      "Mod-Shift-ArrowDown": () => action("moveDown"),
      "Mod-d": () => action("duplicate"),
      Delete: () => action("delete"),
      Backspace: () => action("delete"),
      Escape: () =>
        run((tr) => {
          if (!(tr.selection instanceof NodeRangeSelection)) {
            return false;
          }

          tr.setSelection(
            Selection.near(tr.selection.$head, tr.selection.isForwards ? -1 : 1)
          );

          return true;
        }),
    };
  },
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          handleDOMEvents: {
            cut(view, event) {
              const { selection, tr } = view.state;

              if (!(selection instanceof NodeRangeSelection)) {
                return false;
              }

              event.preventDefault();

              if (!view.editable || !event.clipboardData) {
                return true;
              }

              const { dom, text } = view.serializeForClipboard(
                selection.content()
              );

              try {
                // oxlint-disable-next-line github/no-inner-html -- read ProseMirror’s serialized fragment for rich clipboard transfer, never inject it.
                event.clipboardData.setData("text/html", dom.innerHTML);
                event.clipboardData.setData("text/plain", text);
              } catch {
                // A denied clipboard write must leave the entire range intact.
                return true;
              }

              if (applyBlockAction(tr, "delete", true)) {
                view.dispatch(tr.setMeta("uiEvent", "cut"));
              }

              return true;
            },
          },
          decorations: ({ selection }) =>
            selection instanceof NodeRangeSelection
              ? getNodeRangeDecorations([...selection.ranges])
              : null,
        },
      }),
    ];
  },
});

export { blockSelection, selectBlock };
