import { NodeRangeSelection } from "@tiptap/extension-node-range";
import type { Node, ResolvedPos } from "@tiptap/pm/model";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import type { Selection } from "@tiptap/pm/state";

const isList = (name: string) =>
  name === "bulletList" || name === "orderedList" || name === "taskList";

// Blocks inside these are blocks of their own, not lines of one.
const containers = new Set([
  "callout",
  "detailsContent",
  "tableCell",
  "tableHeader",
]);

// A nested list is a block within its containing item or quote.
const containerDepth = (pos: ResolvedPos) => {
  for (let depth = pos.depth - 1; depth > 0; depth -= 1) {
    const { name } = pos.node(depth).type;

    if (containers.has(name)) {
      return depth;
    }

    if (isList(name) || name === "blockquote") {
      return depth - 1;
    }
  }

  return 0;
};

// A block's name in the menus, where Tiptap has another.
const typeName = ({ type, attrs }: Node) => {
  if (type.name === "heading") {
    return `heading${String(attrs.level)}`;
  }

  return type.name === "details" ? "toggle" : type.name;
};

/** A text selection ending at the start of a block leaves that block untouched. */
const selectedBlocks = (selection: Selection) => {
  const { $from, $to } = selection;

  if (selection instanceof NodeRangeSelection && !$from.depth) {
    return {
      depth: 0,
      parent: $from.doc,
      index: $from.index(),
      end: $to.index(),
      from: selection.from,
      to: selection.to,
    };
  }

  if (selection instanceof NodeSelection && selection.node.isBlock) {
    const { depth, parent } = $from;
    const index = $from.index();

    return {
      depth,
      parent,
      index,
      end: index + 1,
      from: selection.from,
      to: selection.to,
    };
  }

  if (!(selection instanceof TextSelection) || !$from.depth || !$to.depth) {
    return null;
  }

  const depth = containerDepth($from);

  if (depth !== containerDepth($to) || $from.sharedDepth($to.pos) < depth) {
    return null;
  }

  const index = $from.index(depth);
  const last = $to.index(depth);

  const exclude =
    last > index && $to.pos === $to.before(depth + 1) + $to.depth - depth;

  return {
    depth,
    index,
    parent: $from.node(depth),
    end: exclude ? last : last + 1,
    from: $from.before(depth + 1),
    to: exclude ? $to.before(depth + 1) : $to.after(depth + 1),
  };
};

const selectionType = (selection: Selection) => {
  const range = selectedBlocks(selection);

  if (!range) {
    return null;
  }

  let type: string | null = null;

  for (let i = range.index; i < range.end; i += 1) {
    const name = typeName(range.parent.child(i));

    if (type !== null && type !== name) {
      return "mixed";
    }

    type = name;
  }

  return type;
};

export { isList, selectedBlocks, selectionType };
