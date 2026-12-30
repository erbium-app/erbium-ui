---
title: "Data Table"
description: "Search, filters, sorting, selection and pages over rows in the browser or on a server, drawn as a table or a list."
---

## Usage

A data table is TanStack Table v9 with Erbium's opinions built in. `useDataTable` builds the table with every feature registered, and the parts from `@erbium/ui/blocks/data-table` read it from context, so each part needs no props. The state behind it is headless and lives in [`@erbium-ui/react/data-table`](/docs/react/data-table).

```tsx
import {
  DataTable,
  DataTableContent,
  DataTableFilters,
  DataTablePagination,
  DataTableSearch,
  DataTableToolbar,
  DataTableViewOptions,
} from "@erbium/ui/blocks/data-table";
import {
  createDataTableColumnHelper,
  useDataTable,
} from "@erbium/ui/hooks/use-data-table";

const columnHelper = createDataTableColumnHelper<Invoice>();

const columns = columnHelper.columns([
  columnHelper.accessor("customer", { header: "Customer" }),
  columnHelper.accessor("status", {
    header: "Status",
    meta: {
      filter: { label: "Status", options: statusOptions, type: "option" },
    },
  }),
  columnHelper.accessor("amount", {
    header: "Amount",
    meta: { align: "end" },
    size: 120,
  }),
]);

function Invoices({ invoices }: { invoices: Invoice[] }) {
  const table = useDataTable({ columns, data: invoices });

  return (
    <DataTable table={table}>
      <DataTableToolbar>
        <DataTableSearch />
        <DataTableFilters />
        <DataTableViewOptions />
      </DataTableToolbar>
      <DataTableContent />
      <DataTablePagination />
    </DataTable>
  );
}
```

Keep `columns` and `data` stable: at module scope, in a memo, or from a query. Rows with an `id` keep their selection across pages and refetches. Set `paginated: false` to show every row, and leave out `DataTablePagination` or keep it for the count.

## Lists

Not every collection reads well as columns. `DataTableList` takes the place of `DataTableContent` and draws each row as an [`Item`](/docs/components/item), while the search, filters, pages, selection, loading, empty and error states stay the same. Its child draws one row:

```tsx
import { DataTableList } from "@erbium/ui/blocks/data-table-list";
import { DataTableSort } from "@erbium/ui/blocks/data-table-sort";

<DataTable table={table}>
  <DataTableToolbar>
    <DataTableSearch />
    <DataTableFilters />
    <DataTableSort />
  </DataTableToolbar>
  <DataTableList<Task>>
    {(row) => (
      <>
        <DataTableSelectRow row={row} label={`Select ${row.original.title}`} />
        <ItemContent>
          <ItemTitle>{row.original.title}</ItemTitle>
        </ItemContent>
      </>
    )}
  </DataTableList>
  <DataTablePagination />
</DataTable>;
```

The columns still say what can be searched, filtered and sorted; they need no `cell`. A list has no headers to click, so sort it with `DataTableSort`. `size` and `itemVariant` style every item, and `className` lays them out, such as a grid of cards. For a list that needs only filters, [`useListFilters`](/docs/blocks/filters) is smaller.

## Opening rows

`onRowClick` on `DataTable` makes each row open something, such as its detail page. The row arrives typed, so `row.original` is the record:

```tsx
<DataTable table={table} onRowClick={(row) => navigate({ to: "/invoices/$id", params: row.original })}>
```

Clicks on a control inside the row, such as the selection checkbox, a row menu or a link, go to that control alone, so their handlers need no `stopPropagation`. Rows are not focusable, so also render a link to the row in one of its cells: keyboards reach the row through it, and it opens in a new tab.

## Columns

Columns are TanStack column definitions. A data table reads three more things from them:

- `meta.filter` makes the column filterable, with the same config as [Filters](/docs/blocks/filters). `DataTableFilters` offers every filterable column.
- `meta.align: "end"` right-aligns the header and cells, for numbers.
- `size` (in pixels) sets the column's width, 150 by default, as in [TanStack's column sizing](https://tanstack.com/table/latest/docs/framework/react/guide/column-sizing). Columns share any room left over, and a narrower container scrolls sideways. Widths never come from the content, so sample rows cannot size the columns differently from the rows that replace them.
- A column without a `cell` cuts its value off with an ellipsis and shows it in full in a tooltip. A `cell` of your own renders as is: wrap long text in [`Truncate`](/docs/components/truncate).

Every header with a value can be sorted and hidden from its menu. Set `enableSorting: false` or `enableHiding: false` to take an action away. `meta.label` names the column in menus when its `header` is not a string.

### Resizing, pinning and moving

These are off until a table asks for them:

```tsx
const table = useDataTable({
  columns,
  data,
  enableColumnMoving: true,
  enableColumnPinning: true,
  enableColumnResizing: true,
  initialState: { columnPinning: { start: ["select", "id"], end: [] } },
});

useDataTableLayout(table, "invoices-columns");
```

Resizing adds a handle to the edge of each header, which also takes the arrow keys and resets with a double-click. Moving and pinning add items to the header menus. Pins name logical sides, so `start` is the right edge in RTL. `useDataTableLayout`, from `@erbium/ui/hooks/use-data-table-layout`, remembers the order, widths, pins and hidden columns in this browser, under a key of the table's own. `DataTableViewOptions` can reset them.

Give `DataTableContent` a `viewportClassName` with a height, such as `max-h-96`, to scroll the rows under a header that stays in view.

## Selection

Add a selection column with `dataTableSelectColumn`, and row actions with `dataTableActionsColumn`:

```tsx
const columns = columnHelper.columns([
  dataTableSelectColumn<Invoice>(),
  // …
  dataTableActionsColumn<Invoice>({
    cell: ({ row }) => <InvoiceMenu invoice={row.original} />,
  }),
]);
```

A click selects one row. Shift and a click select every row since the last one, and dragging from a checkbox with a mouse or pen selects the rows it crosses; dragging back restores them. Escape clears the selection. To name each checkbox to screen readers, pass a `cell` with `<DataTableSelectRow row={row} label={…} />`. Turn selection off for some rows with `enableRowSelection: (row) => boolean`.

A row that leaves the `data` of a browser table leaves the selection too. A server table keeps rows selected on other pages, so clear the selection yourself after deleting them.

## Server tables

Set `mode: "server"` when a server searches, filters, sorts and pages, and pass the current page as `data`. The request needs the query before the rows exist, so lift the query out of the table with `useDataTableQuery` and send it with the request:

```tsx
const [query, setQuery] = useDataTableQuery({ columns, defaultSorting });
const page = useQuery({
  queryKey: ["invoices", query],
  queryFn: () => fetchInvoices(query),
  placeholderData: keepPreviousData,
});

const table = useDataTable({
  mode: "server",
  columns,
  data: page.data?.rows,
  rowCount: page.data?.total ?? 0,
  sampleData: SAMPLE_ROWS,
  isFetching: page.isFetching,
  error: page.error,
  onRetry: page.refetch,
  query,
  onQueryChange: setQuery,
});
```

The query holds `globalFilter`, `columnFilters` (Erbium filter rules, which `matchesRule` from `@erbium/ui/lib/filter-rules` evaluates), `sorting` and `pagination`. The search and the filters show a change at once and wait for a 300 ms pause before they change the query, so typing a search or picking several options asks for rows once. A filter added from the menu changes nothing until it has a value.

A server table holds one page, so it derives no option counts or number ranges from its rows. Pass counts to `DataTableFilters counts={…}` when the filters should show them, and list `options` in each option column's `meta.filter`.

Leave out `rowCount` when the API does not say how many rows match. The pages then step forward and back without numbers, and a page shorter than the page size is the last one.

## URL state

`useDataTableSearchParams` keeps the query in the URL through TanStack Router, so every view of a table is a link. Share one config between the route and the table:

```tsx
const invoicesTable = {
  columns,
  defaultSorting: [{ id: "issued", desc: true }],
};

export const Route = createFileRoute("/invoices")({
  validateSearch: validateDataTableSearch(invoicesTable),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) =>
    fetchInvoices(parseDataTableSearch(deps, invoicesTable)),
  component: Invoices,
});

function Invoices() {
  const [query, setQuery] = useDataTableSearchParams(invoicesTable);
  const page = Route.useLoaderData();
  const table = useDataTable({
    ...invoicesTable,
    mode: "server",
    data: page.rows,
    rowCount: page.total,
    query,
    onQueryChange: setQuery,
  });
  // …
}
```

The URL reads `?q=erbium&sort=issued.desc,customer&page=2&size=20&status=paid,overdue`. `q` is the search, `sort` the sort order, `page` and `size` the page, and each filterable column keeps its rule under its id, so do not name a column `q`, `sort`, `page` or `size`. A route with more than one table gives each config a `prefix`: `prefix: "users"` writes `?users.q=acme&users.page=2`, so the tables keep separate params. Defaults are left out of the URL, and every change replaces the history entry. `validateDataTableSearch` drops params that do not fit the columns and passes other params through.

## Loading

The table draws the state of its request from `data`, `isFetching` and `error`:

- **First load.** While `data` is `undefined`, a skeleton is drawn from `sampleData`, or from plain rows without it. Give it a full page of rows (`query.pagination.pageSize` of them), so the table keeps its height when the rows arrive. Loads that answer within 150 ms show no skeleton. Pass `id` to `DataTableContent` so a return visit draws the table's last shape.
- **Next query.** The rows on screen dim until the next ones arrive, so keep the previous page as `data`, as `keepPreviousData` does. A refetch of the same query changes nothing on screen.
- **Error.** The message shows above the rows, or in their place before the first load, with a button that calls `onRetry`.
- **No rows.** `empty`, or by default an empty state that offers to clear the search and filters when they hide every row.

The toolbar and header are known, so they stay readable throughout. Parts of your own read the same state from `useDataTableContext().request`.

## Parts

- `DataTable`: provides `table` to the parts inside it. `onRowClick` opens a row.
- `DataTableToolbar`: the row above the table.
- `DataTableSearch`: searches every column. `placeholder` names what it searches.
- `DataTableFilters`: filter chips for the filterable columns. `DataTableFacets` shows a button per column instead; pass `fields` to pick them.
- `DataTableSort` (`@erbium/ui/blocks/data-table-sort`): sorts by one or more columns, the first deciding.
- `DataTableViewOptions`: shows and hides columns, and resets their layout.
- `DataTableContent`: the rows as a table, with `empty`, `id`, `label` and `viewportClassName`.
- `DataTableList` (`@erbium/ui/blocks/data-table-list`): the rows as a list.
- `DataTableSelectAll` and `DataTableSelectRow`: the checkboxes, for a list or a column of your own.
- `DataTablePagination`: the row count, page size and page controls. `pageSizes` sets the sizes it offers.
- `DataTableActionBar`: actions for the selected rows, shown while any are selected. Read their ids with `useDataTableContext().getSelectedRowIds()`; `getSelectedRowModel()` holds only the rows on this page of a server table.

`useDataTableContext` returns the table inside `DataTable`, for parts of your own.

## Portal container

The table's menus portal to the document body, which is hidden while another element is fullscreen. Pass that element as `container` on `DataTable`; its filters, column menus, view options and page size list use it.
