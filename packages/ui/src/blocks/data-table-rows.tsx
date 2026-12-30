import type { Row, RowData } from "@tanstack/react-table";
import { Subscribe } from "@tanstack/react-table";
import * as React from "react";

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "#components/alert";
import { Button } from "#components/button";
import { Checkbox } from "#components/checkbox";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "#components/empty";
import type { MenuContent } from "#components/menu";
import { Skeleton } from "#components/skeleton";
import { useDataTableContext } from "#hooks/use-data-table";
import type {
  DataTableFeatures,
  DataTableInstance,
} from "#hooks/use-data-table";
import { useDragSelect } from "#hooks/use-drag-select";
import { cn } from "#lib/utils";

/*
 * What the views of a data table share, whichever way they draw its rows: loading, errors and the
 * empty state, opening a row, and selecting rows one by one, as a range or by dragging.
 * `DataTableContent` draws the rows as a table and `DataTableList` as a list.
 */

type DataTableRow<TData extends RowData = RowData> = Row<
  DataTableFeatures,
  TData
>;

type DataTableColumn = ReturnType<
  DataTableInstance["getAllLeafColumns"]
>[number];

const isText = <TValue,>(value: TValue): value is TValue & string =>
  typeof value === "string";

/** A column's name in menus: its `meta.label`, its string header, or its id. */
const columnLabel = (column: DataTableColumn) => {
  const { header, meta } = column.columnDef;

  return (
    meta?.label ?? meta?.filter?.label ?? (isText(header) ? header : column.id)
  );
};

interface DataTableSettings {
  /** Where the table's menus portal. */
  container?: React.ComponentProps<typeof MenuContent>["container"];
  /** Opens a row by id, when the table's rows can be opened. */
  openRow?: (rowId: string) => void;
}

const DataTableSettingsContext = React.createContext<DataTableSettings>({});

const useDataTableSettings = () => React.use(DataTableSettingsContext);

/** The rows on screen are samples, so they cannot be selected. */
const LoadingContext = React.createContext(false);

/** Marks a row's checkbox, where a drag over rows starts. */
const selectAttributes = { "data-row-select": "" } as const;
const selectCell = ":is(td, th):has(> [data-row-select])";
const selectHandle = `[data-row-select], ${selectCell}`;

const interactive = `a, button, input, label, select, textarea, [contenteditable], [role=button], [role=checkbox], [role=menuitem], [role=switch], ${selectCell}`;

/** A click on the row itself: not on a control inside it, nor in a menu it opened, nor a text selection. */
const isRowClick = ({
  target,
  currentTarget,
}: React.MouseEvent<HTMLElement>) => {
  if (!(target instanceof Element) || !currentTarget.contains(target)) {
    return false;
  }

  const control = target.closest(interactive);

  return (
    (control === null || !currentTarget.contains(control)) &&
    globalThis.getSelection()?.type !== "Range"
  );
};

/** The props of a row that opens when clicked, or none when rows do not open. */
const useRowOpening = (rowId: string) => {
  const { openRow } = useDataTableSettings();

  if (openRow === undefined) {
    return {};
  }

  return {
    className: "cursor-pointer",
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      if (isRowClick(event)) {
        openRow(rowId);
      }
    },
  };
};

/**
 * Selects rows by dragging from one row's checkbox over others. Spread the handlers on the
 * element whose children are the rows, each with its index as `data-row-index`.
 */
const useRowDragSelect = () => {
  const table = useDataTableContext();
  const { rows } = table.getRowModel();
  const loading = !table.request.hasData;

  return useDragSelect({
    getSelection: () => table.atoms.rowSelection.get(),
    handle: selectHandle,
    resolve(target, container) {
      const element = target.closest<HTMLElement>("[data-row-index]");

      if (loading || element === null || !container.contains(element)) {
        return null;
      }

      const index = Number(element.dataset.rowIndex);
      const row = rows.at(index);

      return row?.getCanSelect() === true && row.getCanMultiSelect()
        ? { index, selected: row.getIsSelected() }
        : null;
    },
    selectRange({ start, end, selected }, initial) {
      const ids = rows
        .slice(start, end + 1)
        .flatMap((row) => (row.getCanSelect() ? [row.id] : []));

      const dragged = new Set(ids);

      const others = Object.keys(initial).filter((id) => !dragged.has(id));

      table.setRowSelection(
        Object.fromEntries(
          (selected ? [...others, ...ids] : others).map((id) => [id, true])
        )
      );
    },
  });
};

/** Renders a row's content again only when the row's own selection changes. */
const RowSelected = <TData extends RowData>({
  row,
  children,
}: {
  row: DataTableRow<TData>;
  children: (selected: boolean) => React.ReactNode;
}) => {
  const loading = React.use(LoadingContext);

  return (
    <Subscribe
      source={row.table.atoms.rowSelection}
      selector={() => row.getIsSelected()}
    >
      {(selected): React.ReactNode => children(selected && !loading)}
    </Subscribe>
  );
};

/** Why the rows could not load, with a way to ask again when the table has one. */
const DataTableError = ({ className }: { className?: string }) => {
  const { error, isFetching, retry } = useDataTableContext().request;

  return (
    <Alert
      variant="error"
      data-slot="data-table-error"
      className={cn(retry !== undefined && "pe-24", className)}
    >
      <AlertTitle>The rows could not load.</AlertTitle>
      {error === undefined || error.message === "" ? null : (
        <AlertDescription>{error.message}</AlertDescription>
      )}
      {retry === undefined ? null : (
        <AlertAction>
          <Button
            variant="outline"
            size="sm"
            disabled={isFetching}
            focusableWhenDisabled
            onClick={() => {
              retry();
            }}
          >
            Try again
          </Button>
        </AlertAction>
      )}
    </Alert>
  );
};

const emptyText = {
  filtered: {
    action: "Clear filters",
    description: "Change the search or filters.",
    title: "No matching rows",
  },
  none: {
    description: "Rows appear here once they are added.",
    title: "No rows yet",
  },
  pastEnd: {
    action: "Go to the first page",
    description: "The rows end on an earlier page.",
    title: "No rows on this page",
  },
};

/**
 * The empty state: offers to clear the search and filters when they hide every row, and the first
 * page when the reader is past the last one.
 */
const DataTableEmpty = () => {
  const table = useDataTableContext();
  const isPastEnd = table.state.pagination.pageIndex > 0;

  const reset = () => {
    if (isPastEnd) {
      table.firstPage();
    } else {
      table.resetColumnFilters(true);
      table.resetGlobalFilter(true);
    }
  };

  const reason = table.request.isFiltered ? "filtered" : "none";
  const text = emptyText[isPastEnd ? "pastEnd" : reason];

  return (
    <Empty className="border-0">
      <EmptyHeader>
        <EmptyTitle>{text.title}</EmptyTitle>
        <EmptyDescription>{text.description}</EmptyDescription>
      </EmptyHeader>
      {"action" in text ? (
        <EmptyContent>
          <Button variant="outline" size="sm" onClick={reset}>
            {text.action}
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  );
};

interface DataTableViewProps {
  /** Remembers the shape of the rows across visits under this key, so a reload draws it exactly. */
  id?: string;
  /** Read to screen readers while the first rows load. */
  label?: string;
}

/**
 * Draws the state of the request around a view: a skeleton until the first rows, dimmed rows while
 * the next ones load, and an error above the rows it could not replace, or in their place.
 */
const DataTableView = ({
  id,
  label = "Loading rows",
  children,
}: DataTableViewProps & { children: React.ReactNode }) => {
  const { hasData, status } = useDataTableContext().request;
  const loading = status === "loading";
  const failed = status === "error";

  return (
    <div data-slot="data-table-view" className="flex flex-col gap-group">
      {failed ? <DataTableError /> : null}
      {failed && !hasData ? null : (
        <Skeleton loading={loading} id={id} label={label}>
          <LoadingContext value={loading}>
            <div
              aria-busy={status === "updating"}
              className="transition-opacity duration-150 aria-busy:opacity-60"
            >
              {children}
            </div>
          </LoadingContext>
        </Skeleton>
      )}
    </div>
  );
};

/**
 * Selects every row on the page: the header of a selection column, or a control above a list.
 * Checked when every row on the page is selected, and mixed while any row is selected, on this
 * page or another, so a selection made elsewhere stays in view.
 */
const DataTableSelectAll = () => {
  const table = useDataTableContext();

  // Samples stand in for the page while it loads, so there is nothing to select yet.
  const loading = !table.request.hasData;

  return (
    // The table keeps its identity when only the selection changes.
    <Subscribe source={table.atoms.rowSelection}>
      {() => {
        const all = !loading && table.getIsAllPageRowsSelected();

        return (
          <Checkbox
            aria-label="Select all rows on this page"
            checked={all}
            indeterminate={!all && table.getSelectedRowIds().length > 0}
            disabled={loading}
            onCheckedChange={(checked) => {
              table.toggleAllPageRowsSelected(checked);
            }}
          />
        );
      }}
    </Subscribe>
  );
};

/**
 * Selects its row. Shift selects every row since the last one, and dragging from it selects the
 * rows it crosses. It is the cell of a selection column, and goes in a list's rows as
 * `<DataTableSelectRow row={row} />`.
 */
const DataTableSelectRow = <TData extends RowData>({
  row,
  label = "Select row",
}: {
  row: DataTableRow<TData>;
  /** Names the checkbox, such as `Select INV-1042`. */
  label?: string;
}) => {
  const loading = React.use(LoadingContext);

  return (
    <Subscribe
      source={row.table.atoms.rowSelection}
      selector={() => row.getIsSelected()}
    >
      {(selected) => (
        <Checkbox
          {...selectAttributes}
          aria-label={label}
          checked={selected && !loading}
          disabled={loading || !row.getCanSelect()}
          onMouseDown={(event) => {
            // Shift and a click would also select the text in between.
            if (event.shiftKey) {
              event.preventDefault();
            }
          }}
          onCheckedChange={(checked, { event }) => {
            row.getToggleSelectedHandler()({
              shiftKey: "shiftKey" in event && event.shiftKey === true,
              target: { checked },
            });
          }}
        />
      )}
    </Subscribe>
  );
};

export {
  columnLabel,
  DataTableEmpty,
  DataTableError,
  DataTableSelectAll,
  DataTableSelectRow,
  DataTableSettingsContext,
  DataTableView,
  RowSelected,
  useDataTableSettings,
  useRowDragSelect,
  useRowOpening,
};

export type {
  DataTableColumn,
  DataTableRow,
  DataTableSettings,
  DataTableViewProps,
};
