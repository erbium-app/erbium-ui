import type { PaginationLayout } from "@erbium-ui/react/pagination/core";

export { usePaginationLayout as usePagination } from "@erbium-ui/react/pagination";

export { getPagination } from "@erbium-ui/react/pagination/core";

export type {
  PaginationItem,
  PaginationOptions,
} from "@erbium-ui/react/pagination/core";

/** The laid out pages of a paginated view. */
type Pagination = PaginationLayout;

export type { Pagination };
