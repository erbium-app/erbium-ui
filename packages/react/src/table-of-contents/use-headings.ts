import * as React from "react";

import type { TableOfContentsEntry } from "./core";

const emptyEntries: readonly TableOfContentsEntry[] = [];

const sameEntries = (
  before: readonly TableOfContentsEntry[],
  after: readonly TableOfContentsEntry[]
) =>
  before.length === after.length &&
  before.every((item, index) => {
    const next = after[index];

    return (
      item.id === next?.id &&
      item.title === next.title &&
      item.depth === next.depth
    );
  });

/** Reads committed Markdown headings, including updates made by an incremental HTML renderer. */
export const useTableOfContentsHeadings = (
  contentRoot: HTMLElement | null,
  /** A unique, stable prefix for one append-only response. */
  idPrefix: string
): readonly TableOfContentsEntry[] => {
  const [snapshot, setSnapshot] = React.useState<{
    root: HTMLElement;
    prefix: string;
    entries: TableOfContentsEntry[];
  }>();

  React.useEffect((): (() => void) | undefined => {
    const window = contentRoot?.ownerDocument.defaultView;

    if (!contentRoot || !window) {
      return undefined;
    }

    let frame = 0;
    let previous: readonly TableOfContentsEntry[] | undefined;

    const collect = () => {
      frame = 0;

      const entries = [
        ...contentRoot.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6"),
      ].flatMap((heading, index) => {
        const title = heading.textContent?.trim();

        if (!title) {
          return [];
        }

        heading.id ||= `${idPrefix}-heading-${index + 1}`;

        return [
          { depth: Number(heading.tagName.slice(1)), id: heading.id, title },
        ];
      });

      if (!previous || !sameEntries(previous, entries)) {
        previous = entries;
        setSnapshot({ entries, prefix: idPrefix, root: contentRoot });
      }
    };

    collect();

    const observer = new MutationObserver(() => {
      if (!frame) {
        frame = window.requestAnimationFrame(collect);
      }
    });

    observer.observe(contentRoot, {
      attributeFilter: ["id"],
      characterData: true,
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [contentRoot, idPrefix]);

  return snapshot?.root === contentRoot && snapshot.prefix === idPrefix
    ? snapshot.entries
    : emptyEntries;
};
