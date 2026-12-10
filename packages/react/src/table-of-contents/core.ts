/** One destination in a table of contents. */
export interface TableOfContentsEntry {
  /** Unique within the source and stable while the entry exists. */
  id: string;
  title: string;
  /** The heading level as written, such as 2 for an `h2`. Entries without one sit at the top. */
  depth?: number;
  /** A line about the section, for previews. */
  description?: string;
}

interface EntryPosition {
  id: string;
  /** Distance below the reading line. `null` when the entry's element is not mounted. */
  offset: number | null;
}

/**
 * Chooses the last entry that has reached its reading line. Entries are in document order.
 * At the scroll end, entries that can no longer reach the line count once they are on screen:
 * `extent` is the distance from the reading line to the bottom of the viewport. When every mounted
 * entry is still below the line, the one before them is being read, even if it is not mounted, as
 * in a virtualized list.
 */
export const getActiveEntry = (
  positions: readonly EntryPosition[],
  atEnd = false,
  extent = Number.POSITIVE_INFINITY
): string | null => {
  let active: string | null = null;
  let firstMounted: number | null = null;

  for (const [index, { id, offset }] of positions.entries()) {
    if (offset !== null) {
      firstMounted ??= index;

      if (offset <= 2 || (atEnd && offset < extent)) {
        active = id;
      }
    }
  }

  if (active !== null || firstMounted === null) {
    return active;
  }

  return positions[Math.max(0, firstMounted - 1)]?.id ?? null;
};

/**
 * Each entry's nesting level, from 0. An entry nests one level under the nearest entry above it
 * with a smaller depth, so a skipped heading level does not indent twice.
 */
export const getEntryLevels = (
  entries: readonly Pick<TableOfContentsEntry, "depth">[]
): number[] => {
  let parents: number[] = [];

  return entries.map(({ depth }) => {
    if (depth === undefined) {
      parents = [];

      return 0;
    }

    parents = parents.filter((parent) => parent < depth);

    return parents.push(depth) - 1;
  });
};

/** Whether two lists describe the same entries in the same order. */
export const isSameEntries = (
  before: readonly TableOfContentsEntry[],
  after: readonly TableOfContentsEntry[]
): boolean =>
  before === after ||
  (before.length === after.length &&
    before.every((entry, index) => {
      const next = after[index];

      return (
        entry.id === next?.id &&
        entry.title === next.title &&
        entry.depth === next.depth &&
        entry.description === next.description
      );
    }));
