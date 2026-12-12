import { NodeRangeSelection } from "@tiptap/extension-node-range";
import { closeHistory } from "@tiptap/pm/history";
import { Fragment } from "@tiptap/pm/model";
import { NodeSelection, Selection, TextSelection } from "@tiptap/pm/state";
import type { Transaction } from "@tiptap/pm/state";

type EditorBlockAction = "duplicate" | "delete" | "moveUp" | "moveDown";

const getSelectedBlock = ({ doc, selection }: Transaction) => {
  const { $from, $to } = selection;

  const index = $from.index(0);

  if (
    selection instanceof NodeRangeSelection &&
    !$from.depth &&
    selection.ranges.length === 1
  ) {
    return { index, node: doc.child(index), pos: selection.from };
  }

  if (selection instanceof NodeSelection && $from.depth === 0) {
    return { index, node: selection.node, pos: selection.from };
  }

  if ($from.depth === 0 || $to.depth === 0 || index !== $to.index(0)) {
    return null;
  }

  return { index, node: doc.child(index), pos: $from.before(1) };
};

const blockRange = (tr: Transaction) => {
  const { selection } = tr;

  if (selection instanceof NodeRangeSelection && selection.$from.depth === 0) {
    return {
      startIndex: selection.$from.index(),
      endIndex: selection.$to.index(),
      from: selection.from,
      to: selection.to,
    };
  }

  const block = getSelectedBlock(tr);

  return block
    ? {
        startIndex: block.index,
        endIndex: block.index + 1,
        from: block.pos,
        to: block.pos + block.node.nodeSize,
      }
    : null;
};

const getChange = (tr: Transaction, action: EditorBlockAction) => {
  const range = blockRange(tr);

  if (!range) {
    return null;
  }

  const { startIndex, endIndex, from, to } = range;
  const { doc } = tr;
  const blocks = doc.slice(from, to).content;

  switch (action) {
    case "duplicate": {
      return {
        ...range,
        from: to,
        startIndex: endIndex,
        replacement: blocks,
        target: to,
      };
    }

    case "delete": {
      const replacement =
        blocks.childCount === doc.childCount
          ? Fragment.from(doc.type.contentMatch.defaultType?.createAndFill())
          : Fragment.empty;

      return { ...range, target: from, replacement };
    }

    case "moveUp": {
      const previous = doc.maybeChild(startIndex - 1);

      if (!previous) {
        return null;
      }

      const target = from - previous.nodeSize;

      return {
        ...range,
        from: target,
        startIndex: startIndex - 1,
        replacement: blocks.append(Fragment.from(previous)),
        target,
      };
    }

    case "moveDown": {
      const next = doc.maybeChild(endIndex);

      if (!next) {
        return null;
      }

      return {
        ...range,
        to: to + next.nodeSize,
        endIndex: endIndex + 1,
        replacement: Fragment.from(next).append(blocks),
        target: from + next.nodeSize,
      };
    }

    default: {
      return null;
    }
  }
};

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
  closeHistory(tr).replaceWith(from, to, replacement);

  if (action === "delete") {
    tr.setSelection(Selection.near(tr.doc.resolve(target)));
  } else if (selection instanceof NodeRangeSelection) {
    const shift = target - selection.from;
    tr.setSelection(
      NodeRangeSelection.create(
        tr.doc,
        selection.anchor + shift,
        selection.head + shift,
        0
      )
    );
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
