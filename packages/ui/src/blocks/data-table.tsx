import { useStableCallback } from "@base-ui/utils/useStableCallback";
import { FlexRender } from "@tanstack/react-table";
import type { RowData } from "@tanstack/react-table";
import * as React from "react";

import { Button } from "#components/button";
import { Icon } from "#components/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "#components/input-group";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuList,
  MenuSeparator,
  MenuTrigger,
} from "#components/menu";
import {
  Pagination,
  PaginationButton,
  PaginationContent,
  PaginationControls,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "#components/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/select";
import { Separator } from "#components/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "#components/table";
import { useDataTableContext } from "#hooks/use-data-table";
import type { DataTableInstance } from "#hooks/use-data-table";
import { useTableFilters } from "#hooks/use-filters";
import { useSearchHighlight } from "#hooks/use-search-highlight";
import { dataTablePageSizes } from "#lib/data-table-search";
import { skeletonKnown } from "#lib/skeleton-hints";
import { cn } from "#lib/utils";

import {
  ColumnResizeHandle,
  DataTableColumnHeader,
  drawnColumns,
  hasSizes,
  isDataColumn,
} from "./data-table-columns";
import type { DataTableHeader } from "./data-table-columns";
import {
  columnLabel,
  DataTableEmpty,
  DataTableSettingsContext,
  DataTableView,
  RowSelected,
  useDataTableSettings,
  useRowDragSelect,
  useRowOpening,
} from "./data-table-rows";
import type {
  DataTableColumn,
  DataTableRow,
  DataTableSettings,
  DataTableViewProps,
} from "./data-table-rows";
import { FilterBar, FilterFacets } from "./filters";

/*
 * A data table is a table built by `useDataTable`, given to `DataTable`,
 * and composed from the parts below. Every part reads the table from context:
 *
 *   <DataTable table={table}>
 *     <DataTableToolbar>
 *       <DataTableSearch />
 *       <DataTableFilters />
 *       <DataTableViewOptions />
 *     </DataTableToolbar>
 *     <DataTableContent />
 *     <DataTablePagination />
 *     <DataTableActionBar>…</DataTableActionBar>
 *   </DataTable>
 *
 * `DataTableList` takes the place of `DataTableContent` where the rows read better as a list, and
 * `DataTableSort` sorts a table without headers to click.
 */

interface DataTableProps<
  TData extends RowData,
> extends React.ComponentProps<"div"> {
  table: DataTableInstance<TData>;
  /**
   * Opens a row, such as its detail page, when the row is clicked. Clicks on a control in the row
   * (a checkbox, a menu, a link) are left to that control. Rows are not focusable, so also render
   * a link to the row in one of its cells for keyboards and for opening it in a new tab.
   */
  onRowClick?: (row: DataTableRow<TData>) => void;
  /** Where the table's menus portal, such as a fullscreen element. Defaults to the body. */
  container?: DataTableSettings["container"];
}

/** Whether a key was pressed in the table itself: in a menu it is the menu's, and in a field the field's. */
const isTableKey = ({
  currentTarget,
  target,
}: React.KeyboardEvent<HTMLElement>) =>
  target instanceof Element &&
  currentTarget.contains(target) &&
  target.closest("input, textarea, [contenteditable]") === null;

/** Provides the table to its parts, which read it from context. */
const DataTable = <TData extends RowData>({
  table,
  onRowClick,
  onKeyDown,
  className,
  container,
  ...props
}: DataTableProps<TData>) => {
  // The table is new on every render, and rows only render when their own content changes.
  const openRow = useStableCallback((rowId: string) => {
    onRowClick?.(table.getRow(rowId, true));
  });

  const canOpen = onRowClick !== undefined;

  const clearOnEscape = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);

    if (event.key !== "Escape" || event.defaultPrevented) {
      return;
    }

    if (isTableKey(event) && table.getSelectedRowIds().length > 0) {
      // One press does one thing: a dialog around the table stays open.
      event.stopPropagation();
      table.resetRowSelection(true);
    }
  };

  const settings = React.useMemo(
    () => ({ container, openRow: canOpen ? openRow : undefined }),
    [canOpen, container, openRow]
  );

  return (
    <table.AppTable>
      <DataTableSettingsContext value={settings}>
        {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- it only hears Escape bubble up from the controls inside; there is nothing here to operate. */}
        <div
          data-slot="data-table"
          className={cn("flex w-full min-w-0 flex-col gap-group", className)}
          onKeyDown={clearOnEscape}
          {...props}
        />
      </DataTableSettingsContext>
    </table.AppTable>
  );
};

/** The row of search, filters and view options above the table. Stays readable while rows load. */
const DataTableToolbar = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="data-table-toolbar"
    className={cn("flex flex-wrap items-center gap-related", className)}
    {...props}
  />
);

/**
 * Searches every column. A server table waits for a pause in typing before it asks for rows;
 * a browser table filters on each keystroke.
 */
const DataTableSearch = ({
  placeholder = "Search",
  className,
}: {
  placeholder?: string;
  className?: string;
}) => {
  const table = useDataTableContext();
  const value = String(table.state.globalFilter);

  return (
    <InputGroup
      data-slot="data-table-search"
      className={cn("w-full sm:max-w-64", className)}
    >
      <InputGroupAddon>
        <Icon name="search-01" aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          table.setGlobalFilter(event.target.value);
        }}
      />
      {value === "" ? null : (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label="Clear search"
            onClick={() => {
              table.setGlobalFilter("");
            }}
          >
            <Icon name="x" aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
};

interface DataTableFiltersProps extends Omit<
  React.ComponentProps<"div">,
  "children"
> {
  /**
   * Option counts by column id, for a server table: it holds one page, so it cannot count every
   * row itself.
   */
  counts?: Partial<Record<string, Map<string, number>>>;
}

/** Filter chips for the columns with a `meta.filter` config: an add-filter menu, then a chip per rule. */
const DataTableFilters = ({ counts, ...props }: DataTableFiltersProps) => {
  const filters = useTableFilters(useDataTableContext(), { counts });
  const { container } = useDataTableSettings();

  return <FilterBar filters={filters} container={container} {...props} />;
};

/** A filter button per filterable column, for tables with a few fixed filters. */
const DataTableFacets = ({
  counts,
  fields,
  ...props
}: DataTableFiltersProps & { fields?: string[] }) => {
  const filters = useTableFilters(useDataTableContext(), { counts });
  const { container } = useDataTableSettings();

  return (
    <FilterFacets
      filters={filters}
      fields={fields}
      container={container}
      {...props}
    />
  );
};

/** Shows and hides columns, and undoes what the reader moved, pinned and resized. */
const DataTableViewOptions = ({ className }: { className?: string }) => {
  const table = useDataTableContext();
  const { container } = useDataTableSettings();

  const columns = table
    .getAllLeafColumns()
    .filter((column) => isDataColumn(column) && column.getCanHide());

  const canArrange =
    table.canMoveColumns ||
    table.options.enableColumnPinning === true ||
    table.options.enableColumnResizing === true;

  return (
    <Menu>
      <MenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className={cn("ms-auto", className)}
          />
        }
      >
        <Icon name="settings-01" aria-hidden="true" data-icon="inline-start" />
        View
      </MenuTrigger>
      <MenuContent align="end" container={container}>
        <MenuList>
          <MenuGroup>
            <MenuLabel>Columns</MenuLabel>
            {columns.map((column) => (
              <MenuCheckboxItem
                key={column.id}
                checked={column.getIsVisible()}
                onCheckedChange={(checked) => {
                  column.toggleVisibility(checked);
                }}
              >
                {columnLabel(column)}
              </MenuCheckboxItem>
            ))}
          </MenuGroup>
          {canArrange ? (
            <>
              <MenuSeparator />
              <MenuItem
                onClick={() => {
                  table.resetColumnOrder();
                  table.resetColumnPinning();
                  table.resetColumnSizing();
                  table.resetColumnVisibility();
                }}
              >
                <Icon name="rotate-ccw" aria-hidden="true" />
                Reset columns
              </MenuItem>
            </>
          ) : null}
        </MenuList>
      </MenuContent>
    </Menu>
  );
};

const ariaSort = { asc: "ascending", desc: "descending" } as const;

type TableStyle = React.CSSProperties & Partial<Record<`--${string}`, string>>;

/** Where a pinned column rests, from the offset the table sets for its place in the row. */
const pinnedStyle = (
  column: DataTableColumn,
  index: number
): React.CSSProperties | undefined => {
  const pinned = column.getIsPinned();

  if (pinned === false) {
    return undefined;
  }

  const offset = `var(--column-${index})`;

  return pinned === "start"
    ? { insetInlineStart: offset }
    : { insetInlineEnd: offset };
};

/** The offsets of the pinned columns, by their place in the row. */
const pinnedOffsets = (columns: DataTableColumn[]) =>
  Object.fromEntries(
    columns.flatMap((column, index) => {
      const pinned = column.getIsPinned();

      if (pinned === false) {
        return [];
      }

      const offset =
        pinned === "start" ? column.getStart("start") : column.getAfter("end");

      return [[`--column-${index}`, `${offset}px`]];
    })
  );

/** What a column gives each of its cells, in the header and the body. */
const columnProps = (column: DataTableColumn, index: number) => ({
  "data-align": column.columnDef.meta?.align,
  "data-pinned": column.getIsPinned() === false ? undefined : "",
  style: pinnedStyle(column, index),
});

const HeaderRow = ({
  headers,
  sticky,
}: {
  headers: DataTableHeader[];
  sticky: boolean;
}) => (
  <TableRow>
    {headers.map((header, index) => {
      const sorted = header.column.getIsSorted();

      return (
        <TableHead
          key={header.id}
          colSpan={header.colSpan}
          aria-sort={sorted === false ? undefined : ariaSort[sorted]}
          data-sticky={sticky ? "" : undefined}
          className="relative data-pinned:table-cell-pinned data-sticky:table-head-sticky data-[align=end]:text-end"
          {...columnProps(header.column, index)}
        >
          {header.isPlaceholder ? null : (
            <div className="flex items-center in-data-[align=end]:justify-end">
              <DataTableColumnHeader header={header} />
            </div>
          )}
          {header.column.getCanResize() && header.subHeaders.length === 0 ? (
            <ColumnResizeHandle header={header} />
          ) : null}
        </TableHead>
      );
    })}
  </TableRow>
);

interface BodyRowProps {
  row: DataTableRow;
  index: number;
  /** The row's cells, a new list only when the columns change. */
  cells: ReturnType<DataTableRow["getVisibleCells"]>;
  /** The column whose cells name the row. */
  headerColumnId: string | undefined;
}

/**
 * A row renders when its data, its columns or its own selection change, and at no other time, so
 * selecting one row of a hundred renders one. A cell that reads anything else subscribes to it.
 */
const BodyRow = React.memo(
  ({ row, index, cells, headerColumnId }: BodyRowProps) => {
    const opening = useRowOpening(row.id);

    return (
      <RowSelected row={row}>
        {(selected) => (
          <TableRow
            data-row-index={index}
            data-state={selected ? "selected" : undefined}
            {...opening}
          >
            {cells.map((cell, cellIndex) =>
              cell.column.id === headerColumnId ? (
                <TableHead
                  key={cell.id}
                  scope="row"
                  data-slot="table-cell"
                  className="font-normal text-foreground data-pinned:table-cell-pinned data-[align=end]:text-end"
                  {...columnProps(cell.column, cellIndex)}
                >
                  <FlexRender cell={cell} />
                </TableHead>
              ) : (
                <TableCell
                  key={cell.id}
                  className="data-pinned:table-cell-pinned data-[align=end]:text-end"
                  {...columnProps(cell.column, cellIndex)}
                >
                  <FlexRender cell={cell} />
                </TableCell>
              )
            )}
          </TableRow>
        )}
      </RowSelected>
    );
  }
);

BodyRow.displayName = "DataTableRow";

/** Rows to measure a skeleton from when the table has no sample rows. */
const PlaceholderRows = ({ columns }: { columns: DataTableColumn[] }) => {
  const { pageSize } = useDataTableContext().state.pagination;

  return Array.from({ length: Math.min(pageSize, 10) }, (_, index) => (
    <TableRow key={index}>
      {columns.map((column) => (
        <TableCell key={column.id}>
          {isDataColumn(column) ? "Loading" : null}
        </TableCell>
      ))}
    </TableRow>
  ));
};

interface DataTableContentProps
  extends Omit<React.ComponentProps<"table">, "id">, DataTableViewProps {
  /** Shown in the body when there are no rows. Defaults to `DataTableEmpty`. */
  empty?: React.ReactNode;
  /**
   * Bounds the height of the table, such as `max-h-96`, so the rows scroll under a header that
   * stays in view.
   */
  viewportClassName?: string;
}

/**
 * The rows as a table, sized by TanStack's column sizing: each column takes its `size`, shares any
 * room left over, and a container narrower than their total scrolls sideways. Widths never come
 * from the content, so sample rows cannot size the columns differently from the rows that
 * replace them.
 */
const DataTableContent = ({
  id,
  label,
  empty,
  className,
  viewportClassName,
  style,
  ...props
}: DataTableContentProps) => {
  const table = useDataTableContext();
  const columns = drawnColumns(table);
  const { rows } = table.getRowModel();
  const loading = table.request.status === "loading";
  const headerColumnId = columns.find(isDataColumn)?.id;
  const dragSelect = useRowDragSelect();
  const totalSize = table.getTotalSize();

  const tableStyle: TableStyle = {
    // oxlint-disable-next-line shadcn/no-inline-styles -- the offsets of pinned columns, as custom properties: they come from the column sizes.
    ...pinnedOffsets(columns),
    minWidth: totalSize,
    // Once a column is resized every one keeps its own width, rather than a share of the room.
    width: hasSizes(table) ? totalSize : undefined,
    ...style,
  };

  return (
    <DataTableView id={id} label={label}>
      <Table
        className={cn("table-fixed", className)}
        style={tableStyle}
        viewportClassName={viewportClassName}
        {...props}
      >
        <colgroup>
          {columns.map((column) => (
            <col key={column.id} style={{ width: column.getSize() }} />
          ))}
        </colgroup>
        <TableHeader {...skeletonKnown}>
          {table.getHeaderGroups().map((headerGroup) => (
            <HeaderRow
              key={headerGroup.id}
              headers={headerGroup.headers}
              sticky={viewportClassName !== undefined}
            />
          ))}
        </TableHeader>
        <TableBody
          ref={useSearchHighlight(String(table.state.globalFilter), {
            phrase: true,
            within: "tbody > tr > *",
          })}
          {...dragSelect}
        >
          {rows.map((row, index) => (
            <BodyRow
              key={row.id}
              row={row}
              index={index}
              cells={row.getVisibleCells()}
              headerColumnId={headerColumnId}
            />
          ))}
          {rows.length === 0 && loading ? (
            <PlaceholderRows columns={columns} />
          ) : null}
          {rows.length === 0 && !loading ? (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={columns.length}
                className="p-0 whitespace-normal"
              >
                {empty ?? <DataTableEmpty />}
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </DataTableView>
  );
};

/** Whether the table knows how many rows match: a server may leave the total out. */
const isCounted = (table: DataTableInstance) =>
  table.options.manualFiltering !== true ||
  table.options.rowCount !== undefined ||
  !table.request.isPaginated;

/** How many rows there are or are selected, in words. */
const describeRows = (table: DataTableInstance) => {
  const selected = table.getSelectedRowIds().length;

  const count = table.getRowCount();

  if (!table.request.hasData) {
    return "";
  }

  if (selected > 0) {
    return isCounted(table)
      ? `${selected.toLocaleString()} of ${count.toLocaleString()} selected`
      : `${selected.toLocaleString()} selected`;
  }

  if (!isCounted(table)) {
    return `Page ${(table.state.pagination.pageIndex + 1).toLocaleString()}`;
  }

  return `${count.toLocaleString()} ${count === 1 ? "row" : "rows"}`;
};

/** Page controls: numbered when the total is known, and only a step each way otherwise. */
const PageControls = () => {
  const table = useDataTableContext();
  const page = table.state.pagination.pageIndex + 1;

  if (isCounted(table)) {
    return (
      <PaginationControls
        page={page}
        pageCount={Math.max(table.getPageCount(), 1)}
        onPageChange={(next) => {
          table.setPageIndex(next - 1);
        }}
      />
    );
  }

  return (
    <PaginationContent>
      <PaginationItem>
        <PaginationPrevious
          disabled={!table.getCanPreviousPage()}
          render={
            <PaginationButton
              onClick={() => {
                table.previousPage();
              }}
            />
          }
        />
      </PaginationItem>
      <PaginationItem>
        <PaginationNext
          disabled={!table.getCanNextPage()}
          render={
            <PaginationButton
              onClick={() => {
                table.nextPage();
              }}
            />
          }
        />
      </PaginationItem>
    </PaginationContent>
  );
};

/**
 * The row count, the page size and the page controls. Counts selected rows while any are
 * selected, and is only the count when the table is not paginated.
 */
const DataTablePagination = ({
  pageSizes = dataTablePageSizes,
  className,
  ...props
}: React.ComponentProps<"div"> & { pageSizes?: readonly number[] }) => {
  const table = useDataTableContext();
  const { container } = useDataTableSettings();
  const { pageSize } = table.state.pagination;

  const sizes = pageSizes.includes(pageSize)
    ? pageSizes
    : [pageSize, ...pageSizes];

  return (
    <div
      data-slot="data-table-pagination"
      className={cn(
        "flex flex-wrap items-center justify-between gap-related text-caption text-muted-foreground",
        className
      )}
      {...props}
    >
      <span aria-live="polite" className="tabular-nums">
        {describeRows(table)}
      </span>
      {table.request.isPaginated ? (
        <div className="flex flex-wrap items-center gap-related">
          <Select
            value={pageSize}
            items={sizes.map((size) => ({
              label: `${size} per page`,
              value: size,
            }))}
            onValueChange={(size) => {
              if (size !== null) {
                table.setPageSize(size);
              }
            }}
          >
            <SelectTrigger size="sm" aria-label="Rows per page">
              <SelectValue />
            </SelectTrigger>
            <SelectContent container={container}>
              {sizes.map((size) => (
                <SelectItem key={size} value={size}>
                  {size} per page
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Pagination className="mx-0 w-auto">
            <PageControls />
          </Pagination>
        </div>
      ) : null}
    </div>
  );
};

/** Actions for the selected rows. Shown while rows are selected; read them with `useDataTableContext`. */
const DataTableActionBar = ({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) => {
  const table = useDataTableContext();
  const selected = table.getSelectedRowIds().length;

  if (selected === 0) {
    return null;
  }

  return (
    <div
      role="toolbar"
      aria-label="Selected rows"
      data-slot="data-table-action-bar"
      className={cn(
        "sticky bottom-4 z-10 mx-auto flex w-fit animate-in items-center gap-related rounded-xl surface-overlay p-1 ps-3 text-caption fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none",
        className
      )}
      {...props}
    >
      <span className="tabular-nums">{selected.toLocaleString()} selected</span>
      <Separator orientation="vertical" className="h-4" />
      {children}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Clear selection"
        onClick={() => {
          table.resetRowSelection(true);
        }}
      >
        <Icon name="x" aria-hidden="true" />
      </Button>
    </div>
  );
};

export {
  DataTable,
  DataTableActionBar,
  DataTableContent,
  DataTableFacets,
  DataTableFilters,
  DataTablePagination,
  DataTableSearch,
  DataTableToolbar,
  DataTableViewOptions,
};

export {
  dataTableActionsColumn,
  DataTableColumnHeader,
  dataTableSelectColumn,
} from "./data-table-columns";

export {
  DataTableEmpty,
  DataTableError,
  DataTableSelectAll,
  DataTableSelectRow,
} from "./data-table-rows";

export type { DataTableContentProps, DataTableFiltersProps, DataTableProps };
