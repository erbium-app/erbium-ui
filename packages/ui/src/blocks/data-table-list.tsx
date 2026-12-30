import type { RowData } from "@tanstack/react-table";
import * as React from "react";

import { Item, ItemContent, ItemGroup, ItemTitle } from "#components/item";
import { useDataTableContext } from "#hooks/use-data-table";
import { useSearchHighlight } from "#hooks/use-search-highlight";

import {
  DataTableEmpty,
  DataTableView,
  RowSelected,
  useRowDragSelect,
  useRowOpening,
} from "./data-table-rows";
import type { DataTableRow, DataTableViewProps } from "./data-table-rows";

/*
 * The rows of a data table as a list, for records that read better as items than as columns. The
 * columns still say what can be searched, filtered and sorted, so every other part works as it
 * does around a table:
 *
 *   <DataTable table={table}>
 *     <DataTableToolbar>
 *       <DataTableSearch />
 *       <DataTableFilters />
 *       <DataTableSort />
 *     </DataTableToolbar>
 *     <DataTableList<Project>>
 *       {(row) => (
 *         <>
 *           <DataTableSelectRow row={row} />
 *           <ItemContent>…</ItemContent>
 *         </>
 *       )}
 *     </DataTableList>
 *   </DataTable>
 */

type ItemProps = React.ComponentProps<typeof Item>;

const DataTableListItem = <TData extends RowData>({
  row,
  index,
  size,
  variant,
  selectable,
  children,
}: Pick<ItemProps, "children" | "size" | "variant"> & {
  row: DataTableRow<TData>;
  index: number;
  selectable: boolean;
}) => {
  const opening = useRowOpening(row.id);

  return (
    <RowSelected row={row}>
      {(selected) => (
        <Item
          render={<li />}
          size={size}
          variant={variant}
          data-row-index={index}
          data-selected={selectable ? selected : undefined}
          {...opening}
        >
          {children}
        </Item>
      )}
    </RowSelected>
  );
};

interface DataTableListProps<TData extends RowData>
  extends
    Omit<React.ComponentProps<typeof ItemGroup>, "children" | "id">,
    DataTableViewProps {
  /** The content of one item, from the parts of `Item`. */
  children: (row: DataTableRow<TData>) => React.ReactNode;
  /** The size of every item. */
  size?: ItemProps["size"];
  /** The surface of every item. */
  itemVariant?: ItemProps["variant"];
  /** Shown in place of the list when there are no rows. Defaults to `DataTableEmpty`. */
  empty?: React.ReactNode;
}

const placeholders = ["first", "second", "third"];

/** The rows of the table as a list of items. Lay it out as a grid with `className`. */
const DataTableList = <TData extends RowData>({
  children,
  size = "sm",
  itemVariant,
  empty,
  id,
  label,
  className,
  ref,
  ...props
}: DataTableListProps<TData>) => {
  const table = useDataTableContext<TData>();
  const { rows } = table.getRowModel();
  const loading = table.request.status === "loading";
  const dragSelect = useRowDragSelect();

  const highlight = useSearchHighlight(String(table.state.globalFilter), {
    phrase: true,
    within: "[data-slot=item]",
  });

  // A list whose rows cannot be selected spaces its items; selected neighbors join.
  const selectable = table.options.enableRowSelection !== false;

  if (rows.length === 0 && !loading) {
    return <DataTableView>{empty ?? <DataTableEmpty />}</DataTableView>;
  }

  return (
    <DataTableView id={id} label={label}>
      <div ref={highlight}>
        <ItemGroup
          // Another page is other content, not rows that come and go.
          key={table.state.pagination.pageIndex}
          ref={ref}
          render={<ul />}
          className={className}
          {...dragSelect}
          {...props}
        >
          {rows.map((row, index) => (
            <DataTableListItem
              key={row.id}
              row={row}
              index={index}
              size={size}
              variant={itemVariant}
              selectable={selectable}
            >
              {children(row)}
            </DataTableListItem>
          ))}
          {rows.length === 0
            ? placeholders.map((name) => (
                <Item key={name} render={<li />} size={size}>
                  <ItemContent>
                    <ItemTitle>Loading this row</ItemTitle>
                  </ItemContent>
                </Item>
              ))
            : null}
        </ItemGroup>
      </div>
    </DataTableView>
  );
};

export { DataTableList };

export type { DataTableListProps };
