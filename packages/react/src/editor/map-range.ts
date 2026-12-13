import type { Range } from "@tiptap/core";
import type { Mapping } from "@tiptap/pm/transform";

// Exclude insertions at the edges. Replacing the whole range removes the
// original target even if the replacement has exactly the same length.
const mapEditorRange = (range: Range, mapping: Mapping): Range | null => {
  const from = mapping.mapResult(range.from, 1);
  const to = mapping.mapResult(range.to, -1);

  return (from.deleted && to.deleted) || from.pos >= to.pos
    ? null
    : { from: from.pos, to: to.pos };
};

export { mapEditorRange };
