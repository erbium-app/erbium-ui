import { Fragment } from "@tiptap/pm/model";
import type { Node } from "@tiptap/pm/model";
import { NodeSelection, Selection, TextSelection } from "@tiptap/pm/state";
import type { EditorState } from "@tiptap/pm/state";

type EditorBlockAction = "duplicate" | "delete" | "moveUp" | "moveDown";

const getBlock = ({ doc, selection }: EditorState) => {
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

const getChange = (state: EditorState, action: EditorBlockAction) => {
  const block = getBlock(state);

  if (!block) {
    return null;
  }

  const { index, node, pos } = block;
  const { doc } = state;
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

const getValidChange = (state: EditorState, action: EditorBlockAction) => {
  const change = getChange(state, action);

  return change &&
    state.doc.canReplace(change.startIndex, change.endIndex, change.replacement)
    ? change
    : null;
};

const canApplyBlockAction = (state: EditorState, action: EditorBlockAction) =>
  getValidChange(state, action) !== null;

const createBlockActionTransaction = (
  state: EditorState,
  action: EditorBlockAction
) => {
  const change = getValidChange(state, action);

  if (!change) {
    return null;
  }

  const { from, to, replacement, target } = change;
  const transaction = state.tr.replaceWith(from, to, replacement);
  const { selection } = state;

  if (action === "delete") {
    transaction.setSelection(Selection.near(transaction.doc.resolve(target)));
  } else {
    const source =
      selection.$from.depth === 0 ? selection.from : selection.$from.before(1);

    const anchor = target + selection.anchor - source;
    const head = target + selection.head - source;
    transaction.setSelection(
      selection instanceof NodeSelection
        ? NodeSelection.create(transaction.doc, anchor)
        : TextSelection.between(
            transaction.doc.resolve(anchor),
            transaction.doc.resolve(head)
          )
    );
  }

  return transaction.scrollIntoView();
};

export { canApplyBlockAction, createBlockActionTransaction };

export type { EditorBlockAction };
