export interface TableOfContentsEntry {
  id: string;
  title: string;
  depth?: number;
}

interface HeadingPosition {
  id: string;
  offset: number;
}

/**
 * Chooses the last heading that has reached its reading line. Entries are in document order.
 * At the scroll end, headings that can no longer reach the line count once they are on screen:
 * `extent` is the distance from the reading line to the bottom of the viewport.
 */
export const getActiveHeading = (
  headings: readonly HeadingPosition[],
  atEnd = false,
  extent = Number.POSITIVE_INFINITY
): string | null => {
  let active = headings[0]?.id ?? null;

  for (const heading of headings) {
    if (heading.offset <= 2 || (atEnd && heading.offset < extent)) {
      active = heading.id;
    }
  }

  return active;
};
