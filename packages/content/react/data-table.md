---
title: "Data Table"
description: "The query, drafts and request state of a searched, filtered, sorted and paged table, for TanStack Table."
---

The state behind a table or list that is searched, filtered, sorted and paged, in the browser or by a server. It holds the query, keeps typing separate from the query a server receives, tells a first load from a refetch, and reads and writes the query as URL params. It returns options for [TanStack Table](https://tanstack.com/table/latest) v9 and renders nothing.

Use the [styled Data Table](/docs/blocks/data-table) for the table, list, toolbar and pages.

**Import:** `@erbium-ui/react/data-table`

## Anatomy

```tsx
import {
  useDataTableQuery,
  useDataTableState,
  useDataTableUpkeep,
} from "@erbium-ui/react/data-table";

const [query, setQuery] = useDataTableQuery({ columns, defaultSorting });
const page = useQuery({
  queryKey: ["tasks", query],
  queryFn: () => fetchTasks(query),
});

const state = useDataTableState({
  mode: "server",
  columns,
  data: page.data?.rows,
  rowCount: page.data?.total,
  isFetching: page.isFetching,
  error: page.error,
  query,
  onQueryChange: setQuery,
});

const table = useTable({ features, columns, ...state.tableOptions });
useDataTableUpkeep(table, state);
```

## Query

A `DataTableQuery` is plain JSON: `globalFilter`, `columnFilters`, `sorting` and `pagination`. The filters are the rules of [Filters](/docs/react/filters). A change to the search, filters or sort returns to the first page.

In `server` mode the search and filters show a change at once and change the query after a 300 ms pause. Sorting and paging change it immediately and take waiting changes with them. If the query changes from elsewhere meanwhile, such as a Back press, the new query wins.

## API reference

### useDataTableState

| Option | Type | Default |
| --- | --- | --- |
| `columns` | Column definitions, with rules under `meta.filter` | — |
| `data` | `TRow[]`, `undefined` until the first load | — |
| `sampleData` | Rows to draw a skeleton from until then | `[]` |
| `mode` | `"client" \| "server"` | `"client"` |
| `rowCount` | `number` of matching rows on the server | Unknown |
| `paginated` | `boolean` | `true` |
| `isFetching` / `error` / `onRetry` | The state of the request | — |
| `query` / `onQueryChange` | The query, when it is kept outside | Own state |
| `defaultPageSize` / `defaultSorting` | Where the query starts | `10` / `[]` |

It returns `tableOptions` for `useTable`, `setQuery`, and `request`:

| Field | Meaning |
| --- | --- |
| `status` | `"loading"` before the first rows, `"updating"` while rows for another query load, `"error"`, or `"idle"` |
| `error` / `retry` | Why the last request failed, and a way to ask again |
| `hasData` | Whether rows have loaded |
| `isFetching` | A request is in flight, also one that changes nothing on screen |
| `isFiltered` | Whether a search or filter applies |
| `isPaginated` | Whether rows are split into pages |

### useDataTableQuery

`useDataTableQuery({ columns, defaultPageSize, defaultSorting })` holds a query in React state and returns `[query, setQuery]`. `setQuery` takes a function of the last query.

### useDataTableUpkeep

`useDataTableUpkeep(table, state)` returns to the last page when rows are removed from under the current one, and drops selected rows that are gone from a browser table.

### URL helpers

`parseDataTableSearch(search, config)`, `toDataTableSearch(query, config)` and `validateDataTableSearch(config)` run on the server or client. They read and write `q`, `sort`, `page`, `size` and one param per filterable column, with an optional `prefix` for a page with several tables.
