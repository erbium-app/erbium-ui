import {
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsNav,
  TableOfContentsRoot,
  TableOfContentsTitle,
  TableOfContentsTrigger,
} from "./parts";

export const TableOfContents = {
  Item: TableOfContentsItem,
  Link: TableOfContentsLink,
  List: TableOfContentsList,
  Nav: TableOfContentsNav,
  Root: TableOfContentsRoot,
  Title: TableOfContentsTitle,
  Trigger: TableOfContentsTrigger,
};

export { useTableOfContents } from "./parts";

export { useTableOfContentsHeadings } from "./use-headings";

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
