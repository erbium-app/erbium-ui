/*
 * What a table shows for the state of its request, and how many pages it can offer.
 */

/**
 * - `loading`: no rows yet.
 * - `updating`: the rows on screen answer an earlier query; the new ones are on their way.
 * - `error`: the request failed. Rows that loaded before stay on screen.
 * - `idle`: the rows answer the query, also while they are fetched again in the background.
 */
type DataTableStatus = "error" | "idle" | "loading" | "updating";

interface DataTableRequest {
  hasData: boolean;
  isFetching: boolean;
  hasError: boolean;
  /** The query changed since the rows on screen arrived. */
  isOutdated: boolean;
}

const getDataTableStatus = ({
  hasData,
  hasError,
  isFetching,
  isOutdated,
}: DataTableRequest): DataTableStatus => {
  if (!hasData) {
    return hasError && !isFetching ? "error" : "loading";
  }

  if (hasError) {
    return "error";
  }

  return isFetching && isOutdated ? "updating" : "idle";
};

interface PageCountOptions {
  /** How many rows there are in all, when known. */
  rowCount?: number;
  pageIndex: number;
  pageSize: number;
  /** How many rows the current page holds. Left out before it loads. */
  pageRows?: number;
}

/**
 * How many pages a server table has, or `-1` while that is unknown, as TanStack Table writes it.
 * Without a total, a page that is not full is the last one.
 */
const getServerPageCount = ({
  rowCount,
  pageIndex,
  pageSize,
  pageRows,
}: PageCountOptions) => {
  if (rowCount !== undefined) {
    return Math.ceil(rowCount / pageSize);
  }

  return pageRows !== undefined && pageRows < pageSize ? pageIndex + 1 : -1;
};

export { getDataTableStatus, getServerPageCount };

export type { DataTableStatus };
