import {
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsNav,
  TableOfContentsRoot,
  TableOfContentsTitle,
  TableOfContentsTrigger,
} from "./parts";

/**
 * Navigation through a document's sections. `Root` takes a source of entries and follows the
 * reader; every other part reads from it.
 */
export const TableOfContents = {
  Item: TableOfContentsItem,
  Link: TableOfContentsLink,
  List: TableOfContentsList,
  Nav: TableOfContentsNav,
  Root: TableOfContentsRoot,
  Title: TableOfContentsTitle,
  Trigger: TableOfContentsTrigger,
};

export { useTableOfContents, useTableOfContentsItem } from "./parts";

export { useTableOfContentsOverlay } from "./use-overlay";

export { useEntriesSource, useHeadingsSource } from "./dom-source";

export { createEntriesStore } from "./source";
