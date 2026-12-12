import { closeHistory } from "@tiptap/pm/history";
import { Fragment } from "@tiptap/pm/model";
import type { Node, Schema } from "@tiptap/pm/model";
import { Selection, TextSelection } from "@tiptap/pm/state";
import type { Transaction } from "@tiptap/pm/state";

import { getSelectedBlock } from "#editor/block-menu/core";
import type { EditorCommand } from "#editor/core";

import { blockType } from "./core";
import type { EditorBlockType } from "./core";

type Conversion = Exclude<EditorBlockType, "horizontalRule">;

const isList = (name: string) =>
  name === "bulletList" || name === "orderedList" || name === "taskList";

// Never flatten descendants or erase a completed task as a side effect of formatting.
const itemText = (item: Node) =>
  item.childCount === 1 && item.attrs.checked !== true ? item.firstChild : null;

const isLine = (node: Node | null): node is Node =>
  node !== null &&
  (["paragraph", "heading"].includes(node.type.name) ||
    (node.type.name === "codeBlock" && !node.textContent.includes("\n")));

const containerTarget = (tr: Transaction, container: Node) => {
  const { $from, $to } = tr.selection;
  const items = container.content.content;

  const read =
    container.type.name === "blockquote" ? (child: Node) => child : itemText;

  // A grip selects the container. A caret targets only its containing item.
  if ($from.depth === 0) {
    return { before: [], lines: items.map(read), after: [] };
  }

  const first = $from.index(1);
  const last = $to.index(1);
  const end = last > first && $to.parentOffset === 0 ? last : last + 1;

  const before = first
    ? [container.copy(Fragment.fromArray(items.slice(0, first)))]
    : [];

  const after: Node[] = [];

  if (end < items.length) {
    const attrs =
      container.type.name === "orderedList"
        ? { ...container.attrs, start: Number(container.attrs.start) + end }
        : container.attrs;

    after.push(container.type.create(attrs, items.slice(end)));
  }

  return { before, after, lines: items.slice(first, end).map(read) };
};

const conversionTarget = (tr: Transaction, type: Conversion) => {
  const block = getSelectedBlock(tr);
  const { $from, $to } = tr.selection;

  if (!block) {
    if ($from.depth !== 1 || $to.depth !== 1) {
      return null;
    }

    const index = $from.index(0);
    const end = $to.index(0) + Number($to.parentOffset > 0);

    return {
      index,
      end,
      from: $from.before(1),
      to: $to.parentOffset ? $to.after(1) : $to.before(1),
      before: [],
      lines: tr.doc.content.content.slice(index, end),
      after: [],
    };
  }

  const { index, node, pos } = block;
  const range = { index, end: index + 1, from: pos, to: pos + node.nodeSize };

  if (node.type.name === "blockquote" || isList(node.type.name)) {
    return type === node.type.name
      ? null
      : { ...range, ...containerTarget(tr, node) };
  }

  if (node.type.name === type) {
    return null;
  }

  return { ...range, before: [], lines: [node], after: [] };
};

const buildBlocks = (
  schema: Schema,
  type: Conversion,
  lines: readonly Node[]
) => {
  const { node, attrs } = blockType(schema, type);
  const text = node?.isTextblock === true ? node : schema.nodes.paragraph;

  if (
    !node ||
    !text ||
    !lines.every((line) => text.validContent(line.content))
  ) {
    return null;
  }

  const blocks = lines.map((line) => text.create(attrs, line.content));

  if (node.isTextblock) {
    return blocks;
  }

  if (isList(type)) {
    const item = schema.nodes[type === "taskList" ? "taskItem" : "listItem"];

    if (
      !item ||
      !blocks.every((line) => item.validContent(Fragment.from(line)))
    ) {
      return null;
    }

    const items = Fragment.fromArray(
      blocks.map((line) => item.create(null, line))
    );

    return node.validContent(items) ? [node.create(null, items)] : null;
  }

  const content = Fragment.fromArray(blocks);

  return node.validContent(content) ? [node.create(null, content)] : null;
};

const convert = (tr: Transaction, type: Conversion, dispatch: boolean) => {
  const target = conversionTarget(tr, type);

  if (!target || !target.lines.every(isLine)) {
    return false;
  }

  const blocks = buildBlocks(tr.doc.type.schema, type, target.lines);

  if (!blocks) {
    return false;
  }

  const { before, after, index, end, from, to } = target;
  const content = Fragment.fromArray([...before, ...blocks, ...after]);

  if (
    !tr.doc.canReplace(index, end, content) ||
    tr.doc.slice(from, to).content.eq(content)
  ) {
    return false;
  }

  if (dispatch) {
    const { $anchor, $head } = tr.selection;
    closeHistory(tr).replaceWith(from, to, content);
    const start = from + (before[0]?.nodeSize ?? 0);
    const first = Selection.near(tr.doc.resolve(start));

    const selection =
      $anchor.sameParent($head) && $anchor.parent.isTextblock
        ? TextSelection.create(
            tr.doc,
            first.from + $anchor.parentOffset,
            first.from + $head.parentOffset
          )
        : first;

    tr.setSelection(selection).scrollIntoView();
  }

  return true;
};

/** Convert selected text blocks without losing marks, nested content or checked tasks. */
const turnIntoEditorBlock = (type: Conversion): EditorCommand => ({
  apply: (chain) =>
    chain.command(({ tr, dispatch }) =>
      convert(tr, type, dispatch !== undefined)
    ),
});

export { turnIntoEditorBlock };
