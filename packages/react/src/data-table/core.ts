/*
 * The data table core, without React: the query and its URL codec, and what a table shows for the
 * state of its request. Safe to import on a server, such as a route loader that reads a query
 * from the URL.
 */

export { isQueryFiltered } from "./query";

export {
  dataTablePageSizes,
  parseDataTableSearch,
  toDataTableSearch,
  validateDataTableSearch,
} from "./search";

export { getDataTableStatus, getServerPageCount } from "./status";

export type {
  DataTableQuery,
  DataTableSearchColumn,
  DataTableSearchConfig,
  DataTableSearchParams,
  PaginationState,
  SortingState,
} from "./search";

export type { DataTableStatus } from "./status";
