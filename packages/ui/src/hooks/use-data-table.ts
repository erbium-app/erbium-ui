import {
  useDataTableState,
  useDataTableUpkeep,
} from "@erbium-ui/react/data-table";
import type {
  DataTableQueryChange,
  DataTableRequestState,
  DataTableStateOptions,
} from "@erbium-ui/react/data-table";
import { useNavigate, useSearch } from "@tanstack/react-router";
import {
  columnFacetingFeature,
  columnFilteringFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createFacetedMinMaxValues,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  createTableHook,
  filterFn_includesString,
  globalFilteringFeature,
  metaHelper,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
} from "@tanstack/react-table";
import type { RowData, TableOptions } from "@tanstack/react-table";
import * as React from "react";

import { useDirection } from "#components/direction";
import { Truncate } from "#components/truncate";
import {
  parseDataTableSearch,
  toDataTableSearch,
} from "#lib/data-table-search";
import type {
  DataTableQuery,
  DataTableSearchConfig,
} from "#lib/data-table-search";
import { filterFn_rule } from "#lib/filter-rules";
import type { FilterColumnMeta } from "#lib/filter-rules";
import type { SearchParams } from "#lib/filter-search";

/** What a data table column says about itself, beyond TanStack's column definition. */
interface DataTableColumnMeta extends FilterColumnMeta {
  /** The column's name in menus. Left out, a string `header` is used, then the column id. */
  label?: string;
  /** Aligns the header and cells, such as `"end"` for numbers. */
  align?: "start" | "end";
}

/** Every feature a data table offers, with the row models a table needs to process rows itself. */
const dataTableFeatures = tableFeatures({
  columnFacetingFeature,
  columnFilteringFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  columnMeta: metaHelper<DataTableColumnMeta>(),
  facetedMinMaxValues: createFacetedMinMaxValues(),
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  // The names `sortFn: "auto"` picks from.
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
});

type DataTableFeatures = typeof dataTableFeatures;

const hasRowId = <TRow>(row: TRow): row is TRow & { id: string | number } => {
  if (typeof row !== "object" || row === null || !("id" in row)) {
    return false;
  }

  return typeof row.id === "string" || typeof row.id === "number";
};

const {
  createAppColumnHelper: createDataTableColumnHelper,
  useAppTable,
  useTableContext,
} = createTableHook({
  // The page changes only when the query does, so a refetch keeps the reader on their page.
  autoResetPageIndex: false,
  // Resizing and pinning are for tables that ask for them; a column can still be pinned in
  // `initialState`.
  enableColumnPinning: false,
  enableColumnResizing: false,
  // A column that renders its plain value cuts it off to fit; a `cell` of its own decides for
  // itself. Sizes are TanStack's: 150px unless the column sets `size`.
  defaultColumn: {
    cell: (info) =>
      React.createElement(
        Truncate,
        { tooltip: true },
        // oxlint-disable-next-line typescript/no-base-to-string -- TanStack's default cell prints any value this way; a column of objects sets its own `cell`.
        String(info.renderValue() ?? "")
      ),
    filterFn: filterFn_rule,
    minSize: 40,
  },
  features: dataTableFeatures,
  // Rows with an `id` keep their selection across pages and refetches.
  getRowId: (row: RowData, index: number) =>
    hasRowId(row) ? String(row.id) : String(index),
  globalFilterFn: filterFn_includesString,
});

// The router types search by the routes an app registers; the table reads whichever route it is on.
const readSearch = (search: SearchParams) => search;

/**
 * A table's query in the URL, so every view of the table is a link. Give the route
 * `validateSearch: validateDataTableSearch(config)` with the same config; a server table's loader
 * can read `parseDataTableSearch(search, config)` instead.
 */
const useDataTableSearchParams = (
  config: DataTableSearchConfig
): readonly [DataTableQuery, DataTableQueryChange] => {
  const { columns, defaultSorting, defaultPageSize, prefix } = config;
  const search = useSearch({ select: readSearch, strict: false });
  const navigate = useNavigate();

  const query = React.useMemo(
    () =>
      parseDataTableSearch(search, {
        columns,
        defaultPageSize,
        defaultSorting,
        prefix,
      }),
    [search, columns, defaultPageSize, defaultSorting, prefix]
  );

  // Changes made before the router re-renders build on each other, not on the stale URL.
  const pending = React.useRef<{ from: DataTableQuery; next: DataTableQuery }>(
    undefined
  );

  const setQuery: DataTableQueryChange = (update) => {
    const last = pending.current?.from === query ? pending.current.next : query;
    const next = update(last);

    if (next === last) {
      return;
    }

    pending.current = { from: query, next };

    // Each change replaces the history entry, so typing a search does not add steps to Back.
    void navigate({
      replace: true,
      search: (prev: SearchParams) => ({
        ...prev,
        ...toDataTableSearch(next, {
          columns,
          defaultPageSize,
          defaultSorting,
          prefix,
        }),
      }),
      to: ".",
    });
  };

  return [query, setQuery] as const;
};

type DataTableOptions<TData extends RowData> = Omit<
  TableOptions<DataTableFeatures, TData>,
  | "data"
  | "features"
  | "manualFiltering"
  | "manualPagination"
  | "manualSorting"
  | "onColumnFiltersChange"
  | "onGlobalFilterChange"
  | "onPaginationChange"
  | "onSortingChange"
  | "pageCount"
  | "rowCount"
> &
  Omit<DataTableStateOptions<TData>, "columns"> & {
    /** Adds moves to the column menus, so readers can order the columns. */
    enableColumnMoving?: boolean;
  };

/** What a data table knows beyond TanStack's table. */
interface DataTableExtras {
  /** The state of the request behind the rows. */
  request: DataTableRequestState;
  canMoveColumns: boolean;
}

/** A table built by `useDataTable`. */
type DataTableInstance<TData extends RowData = RowData> = ReturnType<
  typeof useAppTable<TData>
> &
  DataTableExtras;

/**
 * A data table: TanStack's table with every feature registered, over one query. The same table
 * draws as a table or as a list. It owns its search, filters, sort and page unless given a
 * `query`. Search, filter and sort changes return to the first page.
 *
 * In the browser it searches, filters, sorts and pages the rows it is given. Set
 * `mode: "server"` when a server answers the query and `data` is the current page.
 */
const useDataTable = <TData extends RowData>({
  data,
  sampleData,
  mode,
  rowCount,
  paginated,
  isFetching,
  error,
  onRetry,
  query,
  onQueryChange,
  defaultPageSize,
  defaultSorting,
  // Only the URL reads the prefix; it is taken here so one config can be spread into both hooks.
  prefix: _prefix,
  enableColumnMoving = false,
  state,
  ...options
}: DataTableOptions<TData>): DataTableInstance<TData> => {
  const direction = useDirection();

  const tableState = useDataTableState<TData>({
    columns: options.columns,
    data,
    defaultPageSize,
    defaultSorting,
    error,
    isFetching,
    mode,
    onQueryChange,
    onRetry,
    paginated,
    query,
    rowCount,
    sampleData,
  });

  const { request, tableOptions } = tableState;

  const table = useAppTable<TData>({
    columnResizeDirection: direction,
    columnResizeMode: "onChange",
    ...options,
    ...tableOptions,
    state: { ...state, ...tableOptions.state },
  });

  useDataTableUpkeep(table, tableState);

  return React.useMemo(
    () => Object.assign(table, { canMoveColumns: enableColumnMoving, request }),
    [table, enableColumnMoving, request]
  );
};

const isDataTable = <TData extends RowData>(
  table: ReturnType<typeof useAppTable<TData>>
): table is DataTableInstance<TData> => "request" in table;

/** The table of the `DataTable` around a part. */
const useDataTableContext = <
  TData extends RowData = RowData,
>(): DataTableInstance<TData> => {
  const table = useTableContext<TData>();

  if (!isDataTable(table)) {
    throw new Error("Data table parts need a table built by `useDataTable`.");
  }

  return table;
};

export {
  createDataTableColumnHelper,
  dataTableFeatures,
  useDataTable,
  useDataTableContext,
  useDataTableSearchParams,
};

export { useDataTableQuery } from "@erbium-ui/react/data-table";

export type {
  DataTableQueryChange,
  DataTableRequestState,
} from "@erbium-ui/react/data-table";

export type {
  DataTableColumnMeta,
  DataTableFeatures,
  DataTableInstance,
  DataTableOptions,
};
