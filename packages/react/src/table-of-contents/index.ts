export {
  TableOfContents,
  useTableOfContents,
  useTableOfContentsItem,
  useTableOfContentsOverlay,
  useEntriesSource,
  useHeadingsSource,
  createEntriesStore,
} from "./client";

export type { EntriesSourceOptions, HeadingsSourceOptions } from "./dom-source";

export type {
  TableOfContentsNavigateOptions,
  TableOfContentsSource,
} from "./source";

export type {
  TableOfContentsActiveChangeDetails,
  TableOfContentsItemProps,
  TableOfContentsLinkProps,
  TableOfContentsListProps,
  TableOfContentsNavProps,
  TableOfContentsNavigationDetails,
  TableOfContentsRootProps,
  TableOfContentsTitleProps,
  TableOfContentsTriggerProps,
} from "./parts";

export * from "./core";
