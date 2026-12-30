import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { createRule, filterColumn } from "#filters/core";

import {
  useDataTableQuery,
  useDataTableState,
  useDataTableUpkeep,
} from "./index";
import type { DataTableQuery, DataTableStateOptions } from "./index";

interface Row {
  id: string;
}

const features = tableFeatures({
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  columnFilteringFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
});

const helper = createColumnHelper<typeof features, Row>();

const columns = helper.columns([
  helper.accessor("id", filterColumn({ label: "Id", type: "text" })),
]);

const rowsUpTo = (count: number): Row[] =>
  Array.from({ length: count }, (_, index) => ({ id: `row-${index + 1}` }));

type Options = Omit<DataTableStateOptions<Row>, "columns">;

const useExample = (options: Options) => {
  const state = useDataTableState({ defaultPageSize: 5, ...options, columns });

  const table = useTable({
    columns,
    features,
    getRowId: (row) => row.id,
    globalFilterFn: filterFn_includesString,
    ...state.tableOptions,
  });

  useDataTableUpkeep(table, state);

  return { state, table };
};

/** A server table whose query the test can change from elsewhere, as Back does. */
const useServerExample = (options: Options) => {
  const [query, setQuery] = useDataTableQuery({ columns, defaultPageSize: 5 });

  return {
    ...useExample({
      mode: "server",
      onQueryChange: setQuery,
      query,
      ...options,
    }),
    query,
    setQuery,
  };
};

const idRule = (value: string) => [
  { id: "id", value: createRule("text", [value]) },
];

const pageOf = (query: DataTableQuery) => query.pagination.pageIndex;

const wait = () => {
  act(() => {
    vi.advanceTimersByTime(300);
  });
};

describe("a table in the browser", () => {
  it("searches at once and returns to the first page", () => {
    const { result } = renderHook(useExample, {
      initialProps: { data: rowsUpTo(20) },
    });

    act(() => {
      result.current.table.setPageIndex(2);
    });
    act(() => {
      result.current.table.setGlobalFilter("row-1");
    });

    expect(result.current.table.state.pagination.pageIndex).toBe(0);
    expect(result.current.table.getRowCount()).toBe(11);
    expect(result.current.state.request.isFiltered).toBe(true);
  });

  it("moves to the last page and drops the selection of rows that are gone", () => {
    const { result, rerender } = renderHook(useExample, {
      initialProps: { data: rowsUpTo(12) },
    });

    act(() => {
      result.current.table.setPageIndex(2);
      result.current.table.setRowSelection({ "row-1": true, "row-12": true });
    });
    rerender({ data: rowsUpTo(3) });

    expect(result.current.table.state.pagination.pageIndex).toBe(0);
    expect(result.current.table.getSelectedRowIds()).toStrictEqual(["row-1"]);
  });

  it("shows every row when it is not paginated", () => {
    const { result } = renderHook(useExample, {
      initialProps: { data: rowsUpTo(40), paginated: false },
    });

    expect(result.current.table.getRowModel().rows).toHaveLength(40);
    expect(result.current.table.getPageCount()).toBe(1);
  });

  it("builds two changes in one event on each other", () => {
    const { result } = renderHook(useExample, {
      initialProps: { data: rowsUpTo(3) },
    });

    act(() => {
      result.current.table.setGlobalFilter("row");
      result.current.table.setGlobalFilter((last: string) => `${last}-2`);
    });

    expect(result.current.table.state.globalFilter).toBe("row-2");
    expect(result.current.table.getRowCount()).toBe(1);
  });
});

describe("a server table", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("asks once for a search and a filter made together", () => {
    const { result } = renderHook(useServerExample, {
      initialProps: { data: rowsUpTo(5), rowCount: 50 },
    });

    act(() => {
      result.current.table.setGlobalFilter("a");
    });
    act(() => {
      result.current.table.setColumnFilters(idRule("b"));
    });

    expect(result.current.table.state.globalFilter).toBe("a");
    expect(result.current.query.globalFilter).toBe("");

    wait();

    expect(result.current.query.globalFilter).toBe("a");
    expect(result.current.query.columnFilters).toStrictEqual(idRule("b"));
  });

  it("does not undo a filter from elsewhere with a late one", () => {
    const { result } = renderHook(useServerExample, {
      initialProps: { data: rowsUpTo(5), rowCount: 50 },
    });

    act(() => {
      result.current.table.setColumnFilters(idRule("late"));
    });
    act(() => {
      result.current.setQuery((last) => ({
        ...last,
        columnFilters: idRule("link"),
        pagination: { ...last.pagination, pageIndex: 3 },
      }));
    });
    wait();

    expect(result.current.query.columnFilters).toStrictEqual(idRule("link"));
    expect(result.current.table.state.columnFilters).toStrictEqual(
      idRule("link")
    );
    expect(pageOf(result.current.query)).toBe(3);
  });

  it("shows the query again after Back, once its own filter arrived", () => {
    const { result } = renderHook(useServerExample, {
      initialProps: { data: rowsUpTo(5), rowCount: 50 },
    });

    act(() => {
      result.current.table.setColumnFilters(idRule("a"));
    });
    wait();
    act(() => {
      result.current.setQuery((last) => ({ ...last, columnFilters: [] }));
    });

    expect(result.current.table.state.columnFilters).toStrictEqual([]);
  });

  it("commits a pending search with a new sort", () => {
    const { result } = renderHook(useServerExample, {
      initialProps: { data: rowsUpTo(5), rowCount: 50 },
    });

    act(() => {
      result.current.table.setGlobalFilter("a");
      result.current.state.tableOptions.onSortingChange([
        { desc: true, id: "id" },
      ]);
    });

    expect(result.current.query).toMatchObject({
      globalFilter: "a",
      sorting: [{ desc: true, id: "id" }],
    });
  });

  it("is updating only while the rows answer an earlier query", () => {
    const initialProps: Options = { isFetching: true, rowCount: 50 };

    const { result, rerender } = renderHook(useServerExample, {
      initialProps,
    });

    const status = () => result.current.state.request.status;

    expect(status()).toBe("loading");

    const data = rowsUpTo(5);
    rerender({ data, rowCount: 50 });

    expect(status()).toBe("idle");

    rerender({ data, isFetching: true, rowCount: 50 });

    expect(status()).toBe("idle");

    act(() => {
      result.current.table.setPageIndex(1);
    });

    expect(status()).toBe("updating");

    rerender({ data, rowCount: 50 });

    expect(status()).toBe("idle");
  });

  it("returns from a page past the end once the total is known", () => {
    const initialProps: Options = { data: rowsUpTo(5), rowCount: 50 };

    const { result, rerender } = renderHook(useServerExample, {
      initialProps,
    });

    act(() => {
      result.current.table.setPageIndex(9);
    });
    rerender({ data: [], isFetching: true, rowCount: 12 });

    expect(pageOf(result.current.query)).toBe(9);

    rerender({ data: [], rowCount: 12 });

    expect(pageOf(result.current.query)).toBe(2);
  });

  it("keeps a selection it cannot see, and pages without a total", () => {
    const { result } = renderHook(useServerExample, {
      initialProps: { data: rowsUpTo(5) },
    });

    act(() => {
      result.current.table.setRowSelection({ elsewhere: true });
    });

    expect(result.current.table.getSelectedRowIds()).toStrictEqual([
      "elsewhere",
    ]);
    expect(result.current.table.getPageCount()).toBe(-1);
    expect(result.current.table.getCanNextPage()).toBe(true);
  });
});

const FirstPage = () =>
  useExample({ data: rowsUpTo(8) })
    .table.getRowModel()
    .rows.map((row) => row.id)
    .join(" ");

describe("server rendering", () => {
  it("renders the rows of the first page", () => {
    expect(renderToString(<FirstPage />)).toBe("row-1 row-2 row-3 row-4 row-5");
  });
});
