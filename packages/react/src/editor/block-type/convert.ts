import { closeHistory } from "@tiptap/pm/history";
import { Fragment } from "@tiptap/pm/model";
import type { Node, Schema } from "@tiptap/pm/model";
import { Selection, TextSelection } from "@tiptap/pm/state";
import type { Transaction } from "@tiptap/pm/state";

import type { EditorCommand } from "#editor/core";

import { blockType } from "./core";
import type { EditorBlockType } from "./core";
import { isList, selectedBlocks } from "./range";

type Conversion = Exclude<EditorBlockType, "horizontalRule" | "table">;

// A change of type can remove a checkbox, but must never drop child blocks.
const itemText = (item: Node) =>
  item.childCount === 1 ? item.firstChild : null;

const isLine = (node: Node | null): node is Node =>
  node !== null &&
  (["paragraph", "heading"].includes(node.type.name) ||
    (node.type.name === "codeBlock" && !node.textContent.includes("\n")));

const itemRange = (
  { $from, $to }: Selection,
  index: number,
  count: number,
  depth: number
) => {
  const first =
    $from.depth > depth && index === $from.index(depth)
      ? $from.index(depth + 1)
      : 0;

  if ($to.depth <= depth || index !== $to.index(depth)) {
    return { first, end: count };
  }

  const last = $to.index(depth + 1);

  const atStart =
    $to.depth >= depth + 2 &&
    $to.pos === $to.before(depth + 2) + $to.depth - depth - 1;

  return { first, end: last > first && atStart ? last : last + 1 };
};

const conversionTarget = (tr: Transaction, type: Conversion) => {
  const range = selectedBlocks(tr.selection);

  if (!range) {
    return null;
  }

  const sources: Node[] = [];
  const before: Node[] = [];
  const after: Node[] = [];

  for (let i = range.index; i < range.end; i += 1) {
    const node = range.parent.child(i);

    if (range.end === range.index + 1 && type === node.type.name) {
      return null;
    }

    const quote = ["blockquote", "callout"].includes(node.type.name);

    if (!quote && !isList(node.type.name)) {
      sources.push(node);
      continue;
    }

    const items = node.content.content;

    const { first, end } = itemRange(
      tr.selection,
      i,
      items.length,
      range.depth
    );

    if (first) {
      before.push(node.copy(Fragment.fromArray(items.slice(0, first))));
    }

    if (end < items.length) {
      const attrs =
        node.type.name === "orderedList"
          ? { ...node.attrs, start: Number(node.attrs.start) + end }
          : node.attrs;

      after.push(node.type.create(attrs, items.slice(end)));
    }

    for (const item of items.slice(first, end)) {
      sources.push(item);
    }
  }

  return { ...range, before, after, sources };
};

const isItem = (source: Node) =>
  source.type.name === "taskItem" || source.type.name === "listItem";

const rebuildList = (
  schema: Schema,
  type: Conversion,
  sources: readonly Node[]
) => {
  const { node } = blockType(schema, type);

  // List-to-list changes preserve item sizes, including all paragraphs and sublists.
  if (!node) {
    return null;
  }

  const item = schema.nodes[type === "taskList" ? "taskItem" : "listItem"];

  if (!item || !sources.every((source) => item.validContent(source.content))) {
    return null;
  }

  const items = Fragment.fromArray(
    sources.map((source) =>
      source.type === item ? source : item.create(null, source.content)
    )
  );

  return node.validContent(items) ? [node.create(null, items)] : null;
};

// The first line is the title, which must take everything in it.
const buildToggle = (schema: Schema, [title, ...rest]: readonly Node[]) => {
  const { detailsSummary: summary, detailsContent: content } = schema.nodes;
  const { node, attrs } = blockType(schema, "toggle");
  const body = content?.createAndFill(null, rest);

  if (!node || !summary || !title || !body) {
    return null;
  }

  return summary.validContent(title.content)
    ? [node.create(attrs, [summary.create(null, title.content), body])]
    : null;
};

const buildBlocks = (
  schema: Schema,
  type: Conversion,
  sources: readonly Node[]
) => {
  const { node, attrs } = blockType(schema, type);

  const lines = sources.map((source) =>
    isItem(source) ? itemText(source) : source
  );

  if (!lines.every(isLine)) {
    return null;
  }

  const text = node?.isTextblock === true ? node : schema.nodes.paragraph;

  if (
    !node ||
    !text ||
    !lines.every((line) => text.validContent(line.content))
  ) {
    return null;
  }

  const textAttrs = node.isTextblock ? attrs : null;

  const blocks = lines.map((line) =>
    line.type === text && !textAttrs
      ? line
      : text.create(textAttrs, line.content)
  );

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
      blocks.map((line, index) => {
        const source = sources[index];

        return source?.type === item ? source : item.create(null, line);
      })
    );

    return node.validContent(items) ? [node.create(null, items)] : null;
  }

  if (type === "toggle") {
    return buildToggle(schema, blocks);
  }

  const content = Fragment.fromArray(blocks);

  return node.validContent(content) ? [node.create(null, content)] : null;
};

interface ConvertedRange {
  start: number;
  finish: number;
  /** A prefix split adds a closing and an opening list token. */
  offset: number;
  sameList: boolean;
  toggle: boolean;
  /** Whether the selection reached the end of the converted blocks. */
  throughEnd: boolean;
}

/** The same text, selected in the blocks it was converted to. */
const mapText = (
  doc: Node,
  { anchor, head, $from, $to }: TextSelection,
  { start, finish, offset, sameList, toggle, throughEnd }: ConvertedRange
) => {
  const first = Selection.near(doc.resolve(start));
  const last = Selection.near(doc.resolve(finish), -1);

  if (sameList) {
    return TextSelection.create(
      doc,
      Math.min(last.to, anchor + offset),
      Math.min(last.to, head + offset)
    );
  }

  const left = first.from + $from.parentOffset;

  if (toggle) {
    return TextSelection.create(doc, left);
  }

  const right =
    throughEnd || ($to.parentOffset === 0 && !$from.sameParent($to))
      ? last.to
      : last.$to.start() + $to.parentOffset;

  return anchor > head
    ? TextSelection.create(doc, right, left)
    : TextSelection.create(doc, left, right);
};

const convert = (tr: Transaction, type: Conversion, dispatch: boolean) => {
  const target = conversionTarget(tr, type);

  if (!target) {
    return false;
  }

  const sameList =
    isList(type) &&
    target.sources.every(isItem) &&
    target.end === target.index + 1;

  const build = sameList ? rebuildList : buildBlocks;
  const blocks = build(tr.doc.type.schema, type, target.sources);

  if (!blocks) {
    return false;
  }

  const { before, after, index, end, from, to } = target;
  const content = Fragment.fromArray([...before, ...blocks, ...after]);

  if (
    !target.parent.canReplace(index, end, content) ||
    tr.doc.slice(from, to).content.eq(content)
  ) {
    return false;
  }

  if (dispatch) {
    const { selection } = tr;
    closeHistory(tr).replaceWith(from, to, content);
    const start = from + (before[0]?.nodeSize ?? 0);
    const finish = start + Fragment.fromArray(blocks).size;

    tr.setSelection(
      selection instanceof TextSelection
        ? mapText(tr.doc, selection, {
            start,
            finish,
            sameList,
            offset: before.length ? 2 : 0,
            toggle: type === "toggle",
            throughEnd: selection.to >= to,
          })
        : Selection.near(tr.doc.resolve(start))
    ).scrollIntoView();
  }

  return true;
};

/** Convert selected text blocks without dropping marks or children. */
const turnIntoEditorBlock = (type: Conversion): EditorCommand => ({
  apply: (chain) =>
    chain.command(({ tr, dispatch }) =>
      convert(tr, type, dispatch !== undefined)
    ),
});

export { turnIntoEditorBlock };
