# 17 — Data table and data grid

Reviewed 2026-12-30. The state and URL codec are headless in `packages/react/src/data-table`. `useDataTable` (`packages/ui/src/hooks/use-data-table.ts`) puts them on TanStack Table v9, and the parts are the `data-table*` files in `packages/ui/src/blocks`: `data-table-rows` is what the table and the list share. The earlier `@erbium/data-table` package in elavie (`packages/ui/data-table`) is the reference for the gaps below; take its behavior, not its API.

## Verify

- [ ] Click through in the docs or Storybook: row click (the Client story) ignores the checkbox and selected text; two tables with different `prefix` values on one route keep separate params; selected rows keep their tint while the next page loads.
- [ ] Check the header checkbox and the action bar during a refetch with rows selected on another page.

## Server tables

- [ ] Cursor pagination. A table without `rowCount` already steps Previous and Next. Left: a cursor stack kept in the query (and the URL) so Back works, and a reset to the first page when the search, filters or sort change. elavie's `useCursorPager` and `DataPagination` in `apps/admin/web` show the behavior.
- [ ] A loading state for the pagination and toolbar during a refetch, if testing shows the controls need one (they stay readable now).

## Columns

- [ ] Look at pinned and sticky cells on every surface (page, panel, dialog), in both themes and in RTL: they paint the surface behind them (`packages/ui/src/styles/table.css`).
- [ ] Dragging headers to order columns, if the menu is not enough.
- [ ] Column layouts kept by an app instead of the browser, such as per account. `useDataTableLayout` writes to browser storage only.

## Rows

- [ ] Row virtualization with TanStack Virtual for long client tables, keeping the skeleton and the fixed column widths.
- [ ] Infinite rows: load the next page as the reader nears the end, for feeds where pages do not fit.
- [ ] Decide whether rows that open (`onRowClick`) need a visible affordance or focus beyond the link in a cell.

## Analysis

- [ ] Grouping with aggregated cells and expandable groups (`columnGroupingFeature`, `rowAggregationFeature`, `rowExpandingFeature`), as a separate feature set so plain tables stay small.

## Filters

- [ ] `is empty` and `is not empty` operators for every field type, and `starts with` and `ends with` for text, if product screens need them.
- [ ] OR groups and nested filter groups, with a URL form that stays readable.
- [ ] Saved views: a named query plus column preferences, applied with one navigation.

## Data grid

- [ ] An editable grid on the same features: cell selection and ranges, keyboard navigation, TanStack Form cell editing (Enter and Tab commit, Escape discards), copy, cut and paste as TSV, fill, undo and redo through app-owned commands, row and column virtualization, and an add-row affordance. elavie's `DataSheet` (`packages/ui/data-table/src/sheet`) is the behavioral reference. Applications own persistence.

## Notes

- Keep fetching in applications. The table takes `data`, `rowCount` and a query, and never fetches.
- New features join `dataTableFeatures` only when every table can afford them; heavier ones get their own feature set and hook.
- After changes, regenerate the registry with `vp run registry`.
