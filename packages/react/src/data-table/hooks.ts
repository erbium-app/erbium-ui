import * as React from "react";

import type { FilterState } from "#filters/core";
import { resolveStateProp } from "#internal/resolve";
import { useStableCallback } from "#internal/use-stable-callback";

import {
  applyDrafts,
  changeQuery,
  isQueryFiltered,
  isSameQuery,
  rebaseDrafts,
  sendDrafts,
  withoutDrafts,
} from "./query";
import type { QueryDrafts } from "./query";
import { parseDataTableSearch } from "./search";
import type {
  DataTableQuery,
  DataTableSearchConfig,
  PaginationState,
  SortingState,
} from "./search";
import { getDataTableStatus, getServerPageCount } from "./status";
import type { DataTableStatus } from "./status";

/*
 * The state of a data table, for a TanStack table to render: one query, the drafts that run ahead
 * of it, and the state of the request that answers it. The table is read structurally, so this
 * package does not depend on TanStack Table.
 */

/** Changes a query, as React's state setter does with a function. */
type DataTableQueryChange = (
  update: (query: DataTableQuery) => DataTableQuery
) => void;

type Updater<TValue> = TValue | ((last: TValue) => TValue);

/** How long a server table waits for a pause before it asks for rows, in milliseconds. */
const commitDelay = 300;

/**
 * A table's query in React state. Lift it out of the table when the query must be known before
 * the rows, as a server table's request is.
 */
const useDataTableQuery = (config: DataTableSearchConfig) => {
  const [query, setQuery] = React.useState(() =>
    parseDataTableSearch({}, config)
  );

  return [query, setQuery] as const;
};

interface DataTableStateOptions<TRow> extends DataTableSearchConfig {
  /**
   * The rows: every row, or the current page in `server` mode. Leave it `undefined` until the
   * first response, and keep the last rows while the next ones load.
   */
  data?: readonly TRow[];
  /** Rows to measure a skeleton from while `data` is `undefined`. */
  sampleData?: readonly TRow[];
  /**
   * Who searches, filters, sorts and pages: the browser, with every row in `data`, or a server
   * that answers the query with one page.
   */
  mode?: "client" | "server";
  /** `server` mode: how many rows match in all. Left out, the table pages without a total. */
  rowCount?: number;
  /** Whether rows are split into pages. Turn it off to show every row in `data`. */
  paginated?: boolean;
  /** A request is in flight, the first one or a later one. */
  isFetching?: boolean;
  /** Why the last request failed. */
  error?: Error | null;
  /** Asks for the rows again after an error. */
  onRetry?: () => void;
  /** The query, when it is kept outside the table. Left out, the table keeps its own. */
  query?: DataTableQuery;
  onQueryChange?: DataTableQueryChange;
}

/** What the parts of a table read about its rows, beyond the table itself. */
interface DataTableRequestState {
  status: DataTableStatus;
  error: Error | undefined;
  /** Asks for the rows again, when the table was given a way to. */
  retry: (() => void) | undefined;
  /** Rows have loaded. Until then the table holds only its sample rows. */
  hasData: boolean;
  /** A request is in flight, also one that does not change what is shown. */
  isFetching: boolean;
  /** Whether the rows on screen were searched or filtered. */
  isFiltered: boolean;
  isPaginated: boolean;
}

const noRows: never[] = [];

/**
 * The query on screen and the handlers that change it. Search and filters show at once and reach
 * the query together: right away in the browser, after a pause for a server.
 */
const useQueryDrafts = ({
  query,
  onQueryChange,
  delay,
  initialQuery,
}: {
  query: DataTableQuery;
  onQueryChange: DataTableQueryChange;
  delay: number;
  initialQuery: () => DataTableQuery;
}) => {
  const [seen, setSeen] = React.useState(query);
  const [storedDrafts, setStoredDrafts] = React.useState(withoutDrafts);
  let drafts = storedDrafts;

  if (!isSameQuery(seen, query)) {
    drafts = rebaseDrafts(storedDrafts, query, seen);
    setSeen(query);
    setStoredDrafts(drafts);
  }

  // Two changes in one event build on each other rather than on the last render.
  const latest = React.useRef(drafts);

  React.useInsertionEffect(() => {
    latest.current = drafts;
  });

  const setDrafts = (next: QueryDrafts) => {
    latest.current = next;
    setStoredDrafts(next);
  };

  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  React.useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    []
  );

  /** Gives the drafts to the query, with another change to it. */
  const commit = useStableCallback(
    (change: (last: DataTableQuery) => DataTableQuery) => {
      clearTimeout(timer.current);
      const sending = latest.current;
      setDrafts(sendDrafts(sending));
      onQueryChange((last) =>
        changeQuery(last, change(applyDrafts(last, sending)))
      );
    }
  );

  const commitDrafts = () => {
    commit((last) => last);
  };

  const draft = (next: QueryDrafts) => {
    setDrafts({ ...latest.current, ...next });
    clearTimeout(timer.current);

    if (delay === 0) {
      commitDrafts();
    } else {
      timer.current = setTimeout(commitDrafts, delay);
    }
  };

  const shown: DataTableQuery = {
    ...query,
    columnFilters: drafts.columnFilters?.value ?? query.columnFilters,
    globalFilter: drafts.globalFilter?.value ?? query.globalFilter,
  };

  return {
    shown,
    onColumnFiltersChange: (updater: Updater<FilterState>) => {
      const last = latest.current.columnFilters;

      draft({
        columnFilters: {
          sent: last?.sent ?? [],
          value: resolveStateProp(updater, last?.value ?? query.columnFilters),
        },
      });
    },
    onGlobalFilterChange: (updater: Updater<string>) => {
      const last = latest.current.globalFilter;

      // Resetting TanStack's search gives `undefined`, which its types leave out.
      const value: string | undefined = resolveStateProp(
        updater,
        last?.value ?? query.globalFilter
      );

      draft({ globalFilter: { sent: last?.sent ?? [], value: value ?? "" } });
    },
    onPaginationChange: (updater: Updater<PaginationState>) => {
      onQueryChange((last) => {
        const pagination = resolveStateProp(updater, last.pagination);

        const next = { ...last, pagination };

        return isSameQuery(next, last) ? last : next;
      });
    },
    onSortingChange: (updater: Updater<SortingState>) => {
      commit((last) => {
        const sorting = resolveStateProp(updater, last.sorting);

        return {
          ...last,
          // No order is the default order, as it is in the URL.
          sorting: sorting.length === 0 ? initialQuery().sorting : sorting,
        };
      });
    },
  };
};

type RequestOptions = Pick<
  DataTableStateOptions<never>,
  "error" | "isFetching" | "mode" | "onRetry" | "paginated"
> & { hasData: boolean };

/** What the rows on screen say about the query: whether they answer it yet, and why not. */
const useRequestState = (
  query: DataTableQuery,
  {
    error,
    hasData,
    isFetching = false,
    mode,
    onRetry,
    paginated = true,
  }: RequestOptions
): DataTableRequestState => {
  // The query the rows on screen answer, which lags behind while the next rows load.
  const [answered, setAnswered] = React.useState(query);
  const isOutdated = mode === "server" && !isSameQuery(answered, query);

  if (isOutdated && hasData && !isFetching) {
    setAnswered(query);
  }

  return {
    hasData,
    isFetching,
    error: error ?? undefined,
    isFiltered: isQueryFiltered(isOutdated && hasData ? answered : query),
    isPaginated: paginated,
    retry: onRetry,
    status: getDataTableStatus({
      hasData,
      isFetching,
      isOutdated,
      hasError: error !== undefined && error !== null,
    }),
  };
};

/**
 * The state of a data table. Spread `tableOptions` into TanStack's `useTable`, and give `request`
 * to the parts that draw loading, errors and the empty state. Pass the table it builds to
 * `useDataTableUpkeep`.
 */
const useDataTableState = <TRow>({
  columns,
  data,
  sampleData = noRows,
  mode = "client",
  rowCount,
  paginated = true,
  isFetching,
  error,
  onRetry,
  query: givenQuery,
  onQueryChange,
  defaultPageSize,
  defaultSorting,
}: DataTableStateOptions<TRow>) => {
  const config = { columns, defaultPageSize, defaultSorting };
  const [ownQuery, setOwnQuery] = useDataTableQuery(config);
  const query = givenQuery ?? ownQuery;
  const setQuery = onQueryChange ?? setOwnQuery;
  const isServer = mode === "server";

  const { shown, ...handlers } = useQueryDrafts({
    delay: isServer ? commitDelay : 0,
    initialQuery: () => parseDataTableSearch({}, config),
    onQueryChange: setQuery,
    query,
  });

  const request = useRequestState(query, {
    hasData: data !== undefined,
    error,
    isFetching,
    mode,
    onRetry,
    paginated,
  });

  const serverPageCount = isServer
    ? getServerPageCount({
        ...query.pagination,
        pageRows: data?.length,
        rowCount,
      })
    : undefined;

  return {
    request,
    setQuery,
    tableOptions: {
      ...handlers,
      data: data ?? sampleData,
      manualFiltering: isServer,
      manualPagination: isServer || !paginated,
      manualSorting: isServer,
      pageCount: paginated ? serverPageCount : 1,
      rowCount: isServer ? rowCount : undefined,
      state: shown,
    },
  };
};

/** A table's rows by id. */
type RowsById = Readonly<Partial<Record<string, { id: string }>>>;

/** The parts of a TanStack table that upkeep reads and changes. */
interface UpkeepTable {
  getCoreRowModel: () => { rowsById: RowsById };
  getPageCount: () => number;
  getSelectedRowIds: () => string[];
  setRowSelection: (
    update: (last: Record<string, true>) => Record<string, true>
  ) => void;
}

/**
 * Repairs what a change of rows leaves behind: a page past the last one, and in the browser a
 * selection of rows that are gone. A server table keeps selected rows it cannot see, since they
 * may be on another page.
 */
const useDataTableUpkeep = (
  table: UpkeepTable,
  {
    request,
    setQuery,
    tableOptions,
  }: Pick<
    ReturnType<typeof useDataTableState>,
    "request" | "setQuery" | "tableOptions"
  >
) => {
  const settled = request.status === "idle" && !request.isFetching;
  const pageCount = table.getPageCount();
  const lastPage = Math.max(pageCount - 1, 0);

  const isPastEnd =
    settled &&
    pageCount !== -1 &&
    tableOptions.state.pagination.pageIndex > lastPage;

  const moveTo = useStableCallback((pageIndex: number) => {
    setQuery((last) =>
      last.pagination.pageIndex > pageIndex
        ? { ...last, pagination: { ...last.pagination, pageIndex } }
        : last
    );
  });

  // Before paint, so a page that just emptied is not seen.
  React.useLayoutEffect(() => {
    if (isPastEnd) {
      moveTo(lastPage);
    }
  }, [isPastEnd, lastPage, moveTo]);

  const hasEveryRow = settled && !tableOptions.manualFiltering;
  const { rowsById } = table.getCoreRowModel();

  const dropMissing = useStableCallback((rows: RowsById) => {
    if (table.getSelectedRowIds().some((id) => !Object.hasOwn(rows, id))) {
      table.setRowSelection((last) =>
        Object.fromEntries(
          Object.entries(last).filter(([id]) => Object.hasOwn(rows, id))
        )
      );
    }
  });

  React.useLayoutEffect(() => {
    if (hasEveryRow) {
      dropMissing(rowsById);
    }
  }, [hasEveryRow, rowsById, dropMissing]);
};

export { useDataTableQuery, useDataTableState, useDataTableUpkeep };

export type {
  DataTableQueryChange,
  DataTableRequestState,
  DataTableStateOptions,
};
