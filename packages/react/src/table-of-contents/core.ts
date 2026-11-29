export interface TableOfContentsEntry {
  id: string;
  title: string;
  depth?: number;
}

interface HeadingPosition {
  id: string;
  offset: number;
}

/** Chooses the last heading that has reached its reading line. Entries are in document order. */
export const getActiveHeading = (
  headings: readonly HeadingPosition[],
  atEnd = false,
): string | null => {
  if (atEnd) {
    return headings.at(-1)?.id ?? null;
  }

  let active = headings[0]?.id ?? null;

  for (const heading of headings) {
    if (heading.offset <= 2) {
      active = heading.id;
    }
  }

  return active;
};
