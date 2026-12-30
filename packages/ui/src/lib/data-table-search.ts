/*
 * The URL form of a data table's query, so a sorted, filtered page of a table is a link:
 *
 *   ?q=erbium&sort=issued.desc,customer&page=2&size=20&status=paid,overdue
 *
 * The codec lives in the @erbium-ui/react data table core and is router agnostic; it is safe to
 * call in a route's `validateSearch` or loader on the server.
 */

export {
  dataTablePageSizes,
  parseDataTableSearch,
  toDataTableSearch,
  validateDataTableSearch,
} from "@erbium-ui/react/data-table";

export type {
  DataTableQuery,
  DataTableSearchColumn,
  DataTableSearchConfig,
  DataTableSearchParams,
} from "@erbium-ui/react/data-table";
