import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import type { Selection } from "@tiptap/pm/state";

/** A text selection ending at the start of a block leaves that block untouched. */
const selectedBlocks = (selection: Selection) => {
  const { $from, $to } = selection;
  const index = $from.index(0);

  if (selection instanceof NodeSelection && $from.depth === 0) {
    return { index, end: index + 1, from: selection.from, to: selection.to };
  }

  if (!(selection instanceof TextSelection) || !$from.depth || !$to.depth) {
    return null;
  }

  const last = $to.index(0);
  const exclude = last > index && $to.pos === $to.before(1) + $to.depth;

  return {
    index,
    end: exclude ? last : last + 1,
    from: $from.before(1),
    to: exclude ? $to.before(1) : $to.after(1),
  };
};

const selectionType = (selection: Selection) => {
  const range = selectedBlocks(selection);

  if (!range) {
    return null;
  }

  const { doc } = selection.$from;
  let type: string | null = null;

  for (let i = range.index; i < range.end; i += 1) {
    const node = doc.child(i);

    const name =
      node.type.name === "heading"
        ? `heading${String(node.attrs.level)}`
        : node.type.name;

    if (type !== null && type !== name) {
      return "mixed";
    }

    type = name;
  }

  return type;
};

export { selectedBlocks, selectionType };
