import { FlexRender } from "@tanstack/react-table";
import type { DisplayColumnDef, RowData } from "@tanstack/react-table";
import * as React from "react";

import { Button } from "#components/button";
import { useDirection } from "#components/direction";
import { Icon } from "#components/icon";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "#components/menu";
import { useDataTableContext } from "#hooks/use-data-table";
import type {
  DataTableFeatures,
  DataTableInstance,
} from "#hooks/use-data-table";

import {
  columnLabel,
  DataTableSelectAll,
  DataTableSelectRow,
  useDataTableSettings,
} from "./data-table-rows";
import type { DataTableColumn } from "./data-table-rows";

/*
 * The columns of a data table: their headers, with the menu that sorts, moves, pins and hides
 * them and the edge that resizes them, and the ready-made selection and actions columns.
 */

type DataTableHeader = ReturnType<DataTableInstance["getFlatHeaders"]>[number];

/** The visible columns in the order they are drawn: pinned to the start, free, pinned to the end. */
const drawnColumns = (table: DataTableInstance) => [
  ...table.getStartVisibleLeafColumns(),
  ...table.getCenterVisibleLeafColumns(),
  ...table.getEndVisibleLeafColumns(),
];

const isDataColumn = (column: DataTableColumn) =>
  column.accessorFn !== undefined;

const headerButtonSelector = "[data-column-menu]";

/** The header button to focus once a column is hidden: the next one, or the last before it. */
const neighborButton = (button: HTMLElement | null) => {
  const cell = button?.closest("th");

  const buttonsOn = (side: "nextElementSibling" | "previousElementSibling") => {
    for (
      let sibling = cell?.[side];
      sibling !== undefined && sibling !== null;
      sibling = sibling[side]
    ) {
      const found = sibling.querySelector<HTMLElement>(headerButtonSelector);

      if (found !== null) {
        return found;
      }
    }

    return null;
  };

  return buttonsOn("nextElementSibling") ?? buttonsOn("previousElementSibling");
};

/** The free data column before (`-1`) or after (`1`) a column, or `undefined` at the edge. */
const columnBeside = (
  table: DataTableInstance,
  column: DataTableColumn,
  step: -1 | 1
) => {
  const columns = table.getCenterVisibleLeafColumns().filter(isDataColumn);
  const index = columns.findIndex(({ id }) => id === column.id);

  return columns[index + step];
};

/** Swaps a column with the data column beside it, `-1` before or `1` after. */
const moveColumn = (
  table: DataTableInstance,
  column: DataTableColumn,
  step: -1 | 1
) => {
  const neighbor = columnBeside(table, column, step);

  if (neighbor === undefined) {
    return;
  }

  table.setColumnOrder(
    table.getAllLeafColumns().map(({ id }) => {
      if (id === column.id) {
        return neighbor.id;
      }

      return id === neighbor.id ? column.id : id;
    })
  );
};

const ColumnSortItems = ({ column }: { column: DataTableColumn }) => (
  <MenuGroup>
    <MenuItem
      onClick={() => {
        column.toggleSorting(false);
      }}
    >
      <Icon name="chevron-up" aria-hidden="true" />
      Sort ascending
    </MenuItem>
    <MenuItem
      onClick={() => {
        column.toggleSorting(true);
      }}
    >
      <Icon name="chevron-down" aria-hidden="true" />
      Sort descending
    </MenuItem>
    {column.getIsSorted() === false ? null : (
      <MenuItem
        onClick={() => {
          column.clearSorting();
        }}
      >
        <Icon name="x" aria-hidden="true" />
        Clear sort
      </MenuItem>
    )}
  </MenuGroup>
);

/** The sides before and after a column as they are seen, whatever the direction. */
const useSides = () =>
  useDirection() === "rtl"
    ? ({ after: "left", before: "right" } as const)
    : ({ after: "right", before: "left" } as const);

const ColumnPinItems = ({ column }: { column: DataTableColumn }) => {
  const { after, before } = useSides();
  const pinned = column.getIsPinned();

  const places = [
    { icon: "lock", label: `Pin to the ${before}`, place: "start" },
    { icon: "lock", label: `Pin to the ${after}`, place: "end" },
    { icon: "x", label: "Unpin", place: false },
  ] as const;

  return places.flatMap(({ icon, label, place }) =>
    place === pinned
      ? []
      : [
          <MenuItem
            key={label}
            onClick={() => {
              column.pin(place);
            }}
          >
            <Icon name={icon} aria-hidden="true" />
            {label}
          </MenuItem>,
        ]
  );
};

/** Moves and pins a column. */
const ColumnPlaceItems = ({
  column,
  canMove,
}: {
  column: DataTableColumn;
  canMove: boolean;
}) => {
  const table = useDataTableContext();
  const { after, before } = useSides();
  const pinned = column.getIsPinned();

  return (
    <MenuGroup>
      {canMove && pinned === false ? (
        <>
          <MenuItem
            disabled={columnBeside(table, column, -1) === undefined}
            onClick={() => {
              moveColumn(table, column, -1);
            }}
          >
            <Icon name={`chevron-${before}`} aria-hidden="true" />
            Move {before}
          </MenuItem>
          <MenuItem
            disabled={columnBeside(table, column, 1) === undefined}
            onClick={() => {
              moveColumn(table, column, 1);
            }}
          >
            <Icon name={`chevron-${after}`} aria-hidden="true" />
            Move {after}
          </MenuItem>
        </>
      ) : null}
      {column.getCanPin() ? <ColumnPinItems column={column} /> : null}
    </MenuGroup>
  );
};

/**
 * A header cell's content. A column that can be sorted, moved, pinned or hidden opens a menu with
 * those actions; the current sort shows as an arrow.
 */
const DataTableColumnHeader = ({ header }: { header: DataTableHeader }) => {
  const table = useDataTableContext();
  const { container } = useDataTableSettings();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const { column } = header;
  const isData = isDataColumn(column);
  const canSort = column.getCanSort();
  const canHide = isData && column.getCanHide();
  const canMove = isData && table.canMoveColumns;
  const canPlace = isData && (canMove || column.getCanPin());
  const sorted = column.getIsSorted();
  const content = <FlexRender header={header} />;

  if (!canSort && !canHide && !canPlace) {
    return content;
  }

  const hide = () => {
    const next = neighborButton(triggerRef.current);
    column.toggleVisibility(false);

    // The menu closes with its column, so focus moves to a header that is still there.
    setTimeout(() => {
      next?.focus();
    }, 0);
  };

  return (
    <Menu>
      <MenuTrigger
        ref={triggerRef}
        data-column-menu=""
        render={
          // Its padding and border hang outside the cell's, so the label lines up with the rows.
          <Button
            variant="ghost"
            size="xs"
            className="-mx-1.75 min-w-0 shrink text-control"
          />
        }
      >
        <span className="truncate">{content}</span>
        {sorted === false ? null : (
          <Icon
            name={sorted === "asc" ? "chevron-up" : "chevron-down"}
            aria-hidden="true"
            data-icon="inline-end"
          />
        )}
      </MenuTrigger>
      <MenuContent
        align={column.columnDef.meta?.align === "end" ? "end" : "start"}
        container={container}
      >
        {canSort ? <ColumnSortItems column={column} /> : null}
        {canSort && canPlace ? <MenuSeparator /> : null}
        {canPlace ? (
          <ColumnPlaceItems column={column} canMove={canMove} />
        ) : null}
        {(canSort || canPlace) && canHide ? <MenuSeparator /> : null}
        {canHide ? (
          <MenuItem onClick={hide}>
            <Icon name="eye-off" aria-hidden="true" />
            Hide column
          </MenuItem>
        ) : null}
      </MenuContent>
    </Menu>
  );
};

const hasSizes = (table: DataTableInstance) =>
  Object.keys(table.state.columnSizing).length > 0;

/**
 * Gives every column the width it is drawn at. Columns share the room left in a wide container
 * until the first one is resized; from then on each keeps its own width, so the edge being
 * dragged stays under the pointer.
 */
const keepDrawnSizes = (table: DataTableInstance, handle: HTMLElement) => {
  const cells = handle.closest("tr")?.children;

  if (cells === undefined || hasSizes(table)) {
    return;
  }

  const widths = drawnColumns(table).map((column, index): [string, number] => [
    column.id,
    cells.item(index)?.getBoundingClientRect().width ?? 0,
  ]);

  // Grouped headers span several columns, so the row of handles must have a cell for each.
  if (
    widths.length === cells.length &&
    widths.every(([, width]) => width !== 0)
  ) {
    table.setColumnSizing(Object.fromEntries(widths));
  }
};

const resizeStep = 16;

/** The edge of a header cell: drag it or use the arrow keys to resize, double-click to reset. */
const ColumnResizeHandle = ({ header }: { header: DataTableHeader }) => {
  const table = useDataTableContext();
  const forwardKey = useDirection() === "rtl" ? "ArrowLeft" : "ArrowRight";
  const { column } = header;
  const { minSize = 0, maxSize = Infinity } = column.columnDef;
  const startResize = header.getResizeHandler();

  const start = (
    event: React.MouseEvent<HTMLElement> | React.TouchEvent<HTMLElement>
  ) => {
    keepDrawnSizes(table, event.currentTarget);
    startResize(event);
  };

  return (
    <div
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a separator that takes focus is the ARIA pattern for a splitter, which `hr` is not.
      role="separator"
      aria-orientation="vertical"
      aria-label={`Resize ${columnLabel(column)}`}
      aria-valuenow={Math.round(column.getSize())}
      aria-valuemin={minSize}
      aria-valuemax={Number.isFinite(maxSize) ? maxSize : undefined}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a focusable separator is a widget.
      tabIndex={0}
      data-resizing={column.getIsResizing() ? "" : undefined}
      className="absolute inset-y-0 inset-e-0 w-2 cursor-col-resize touch-none border-e-2 border-transparent outline-none select-none hover:border-border focus-visible:border-ring data-resizing:border-ring"
      onMouseDown={start}
      onTouchStart={start}
      onDoubleClick={() => {
        column.resetSize();
      }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
          return;
        }

        event.preventDefault();
        keepDrawnSizes(table, event.currentTarget);
        const step = event.key === forwardKey ? resizeStep : -resizeStep;

        table.setColumnSizing((last) => ({
          ...last,
          [column.id]: Math.min(
            Math.max((last[column.id] ?? column.getSize()) + step, minSize),
            maxSize
          ),
        }));
      }}
    />
  );
};

type DisplayColumn<TData extends RowData> = DisplayColumnDef<
  DataTableFeatures,
  TData
>;

/**
 * A selection column: a checkbox per row and one for the page. Selecting works with Shift for a
 * range and by dragging over rows. Give the options of a display column to change it.
 */
const dataTableSelectColumn = <TData extends RowData>(
  options?: Partial<DisplayColumn<TData>>
): DisplayColumn<TData> => ({
  cell: ({ row }) => <DataTableSelectRow row={row} />,
  enableHiding: false,
  enableResizing: false,
  header: () => <DataTableSelectAll />,
  id: "select",
  size: 40,
  ...options,
});

/** A column of row actions, such as a menu, at the end of the row. Its `cell` draws them. */
const dataTableActionsColumn = <TData extends RowData>(
  options: Partial<DisplayColumn<TData>> & Pick<DisplayColumn<TData>, "cell">
): DisplayColumn<TData> => ({
  enableHiding: false,
  enableResizing: false,
  header: () => <span className="sr-only">Actions</span>,
  id: "actions",
  meta: { align: "end" },
  size: 56,
  ...options,
});

export {
  ColumnResizeHandle,
  dataTableActionsColumn,
  DataTableColumnHeader,
  dataTableSelectColumn,
  drawnColumns,
  hasSizes,
  isDataColumn,
};

export type { DataTableHeader };
