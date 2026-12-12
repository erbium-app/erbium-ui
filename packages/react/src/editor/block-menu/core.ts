import { Fragment } from "@tiptap/pm/model";
import type { Node } from "@tiptap/pm/model";
import { NodeSelection, Selection, TextSelection } from "@tiptap/pm/state";
import type { Transaction } from "@tiptap/pm/state";

type EditorBlockAction = "duplicate" | "delete" | "moveUp" | "moveDown";

const getSelectedBlock = ({ doc, selection }: Transaction) => {
  const { $from, $to } = selection;

  const index = $from.index(0);

  if (selection instanceof NodeSelection && $from.depth === 0) {
    return { index, node: selection.node, pos: selection.from };
  }

  if ($from.depth === 0 || $to.depth === 0 || index !== $to.index(0)) {
    return null;
  }

  return { index, node: doc.child(index), pos: $from.before(1) };
};

const getChange = (tr: Transaction, action: EditorBlockAction) => {
  const block = getSelectedBlock(tr);

  if (!block) {
    return null;
  }

  const { index, node, pos } = block;
  const { doc } = tr;
  const end = pos + node.nodeSize;

  switch (action) {
    case "duplicate": {
      return {
        from: end,
        to: end,
        startIndex: index + 1,
        endIndex: index + 1,
        replacement: Fragment.from(node),
        target: end,
      };
    }

    case "delete": {
      const replacement =
        doc.childCount === 1
          ? Fragment.from(doc.type.contentMatch.defaultType?.createAndFill())
          : Fragment.empty;

      return {
        from: pos,
        to: end,
        startIndex: index,
        endIndex: index + 1,
        target: pos,
        replacement,
      };
    }

    case "moveUp": {
      const previous = doc.maybeChild(index - 1);

      return previous
        ? swapBlocks(previous, node, pos - previous.nodeSize, index - 1, "up")
        : null;
    }

    case "moveDown": {
      const next = doc.maybeChild(index + 1);

      return next ? swapBlocks(node, next, pos, index, "down") : null;
    }

    default: {
      return null;
    }
  }
};

const swapBlocks = (
  first: Node,
  second: Node,
  from: number,
  index: number,
  direction: "up" | "down"
) => ({
  from,
  to: from + first.nodeSize + second.nodeSize,
  startIndex: index,
  endIndex: index + 2,
  replacement: Fragment.fromArray([second, first]),
  target: direction === "up" ? from : from + second.nodeSize,
});

/**
 * Applies a block action to the transaction's top-level block, keeping the selection on the
 * moved or copied block. Without `dispatch` it only reports whether the action applies.
 */
const applyBlockAction = (
  tr: Transaction,
  action: EditorBlockAction,
  dispatch: boolean
) => {
  const change = getChange(tr, action);

  if (
    !change ||
    !tr.doc.canReplace(change.startIndex, change.endIndex, change.replacement)
  ) {
    return false;
  }

  if (!dispatch) {
    return true;
  }

  const { from, to, replacement, target } = change;
  const { selection } = tr;
  tr.replaceWith(from, to, replacement);

  if (action === "delete") {
    tr.setSelection(Selection.near(tr.doc.resolve(target)));
  } else {
    const source =
      selection.$from.depth === 0 ? selection.from : selection.$from.before(1);

    const anchor = target + selection.anchor - source;
    const head = target + selection.head - source;
    tr.setSelection(
      selection instanceof NodeSelection
        ? NodeSelection.create(tr.doc, anchor)
        : TextSelection.between(tr.doc.resolve(anchor), tr.doc.resolve(head))
    );
  }

  tr.scrollIntoView();

  return true;
};

export { applyBlockAction, getSelectedBlock };

export type { EditorBlockAction };
