import { closeHistory } from "@tiptap/pm/history";
import { Fragment } from "@tiptap/pm/model";
import type { NodeType, Schema } from "@tiptap/pm/model";
import { Selection } from "@tiptap/pm/state";
import type { Transaction } from "@tiptap/pm/state";

import { getSelectedBlock } from "#editor/block-menu/core";
import type { EditorCommand } from "#editor/core";

type EditorBlockType =
  | "paragraph"
  | "heading1"
  | "heading2"
  | "heading3"
  | "bulletList"
  | "orderedList"
  | "taskList"
  | "blockquote"
  | "codeBlock"
  | "horizontalRule"
  | "toggle"
  | "callout"
  | "table";

const blockType = (schema: Schema, type: EditorBlockType) => {
  if (type === "heading1" || type === "heading2" || type === "heading3") {
    return {
      node: schema.nodes.heading,
      attrs: { level: Number(type.at(-1)) },
    };
  }

  if (type === "toggle") {
    return { node: schema.nodes.details, attrs: { open: true } };
  }

  return { node: schema.nodes[type], attrs: null };
};

// Three columns under a header row, the smallest table that reads as one.
const createTable = ({ nodes }: Schema) => {
  const { table, tableRow, tableHeader, tableCell } = nodes;

  const row = (cell?: NodeType) => {
    const filled = cell?.createAndFill();

    return filled ? tableRow?.create(null, [filled, filled, filled]) : null;
  };

  const header = row(tableHeader);
  const body = row(tableCell);

  return table && header && body
    ? table.create(null, [header, body, body])
    : null;
};

const insertBlock = (
  tr: Transaction,
  type: EditorBlockType,
  dispatch: boolean
) => {
  const block = getSelectedBlock(tr);
  const { schema } = tr.doc.type;
  const { node, attrs } = blockType(schema, type);

  const next =
    type === "table" ? createTable(schema) : node?.createAndFill(attrs);

  if (!block || !next) {
    return false;
  }

  const replace = block.node.isTextblock && block.node.content.size === 0;
  const index = replace ? block.index : block.index + 1;
  const end = block.pos + block.node.nodeSize;
  const start = replace ? block.pos : end;

  const paragraph =
    (next.isAtom || type === "table") && end === tr.doc.content.size
      ? schema.nodes.paragraph?.createAndFill()
      : null;

  const content = Fragment.fromArray(paragraph ? [next, paragraph] : [next]);

  if (!tr.doc.canReplace(index, block.index + 1, content)) {
    return false;
  }

  if (dispatch) {
    // A slash command already deleted its trigger in this transaction.
    if (!tr.docChanged) {
      closeHistory(tr);
    }

    tr.replaceWith(start, end, content);
    const caret = next.isAtom ? start + next.nodeSize : start;
    tr.setSelection(Selection.near(tr.doc.resolve(caret))).scrollIntoView();
  }

  return true;
};

/** Fill an empty top-level text block, or insert after the complete current block. */
const insertEditorBlock = (type: EditorBlockType): EditorCommand => ({
  apply: (chain) =>
    chain.command(({ tr, dispatch }) =>
      insertBlock(tr, type, dispatch !== undefined)
    ),
});

export { blockType, insertEditorBlock };

export type { EditorBlockType };
