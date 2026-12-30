import {
  DataTable,
  DataTableActionBar,
  DataTableFilters,
  DataTablePagination,
  DataTableSearch,
  DataTableSelectRow,
  DataTableToolbar,
} from "@erbium/ui/blocks/data-table";
import { DataTableList } from "@erbium/ui/blocks/data-table-list";
import { DataTableSort } from "@erbium/ui/blocks/data-table-sort";
import { Badge } from "@erbium/ui/components/badge";
import { Button } from "@erbium/ui/components/button";
import {
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@erbium/ui/components/item";
import {
  createDataTableColumnHelper,
  useDataTable,
} from "@erbium/ui/hooks/use-data-table";

import {
  labelOf,
  priorityOptions,
  priorityVariant,
  statusOptions,
  tasks,
} from "#filters/data";
import type { Task } from "#filters/data";

const columnHelper = createDataTableColumnHelper<Task>();

// The list draws its own rows, so the columns only say what can be searched, filtered and sorted.
const columns = columnHelper.columns([
  columnHelper.accessor("title", {
    header: "Title",
    meta: { filter: { icon: "file-text", label: "Title", type: "text" } },
  }),
  columnHelper.accessor("status", {
    header: "Status",
    meta: {
      filter: {
        icon: "circle-check",
        label: "Status",
        options: statusOptions,
        type: "option",
      },
    },
  }),
  // No `options`: the choices and their counts come from the rows.
  columnHelper.accessor("assignee", {
    header: "Assignee",
    meta: { filter: { icon: "user", label: "Assignee", type: "option" } },
  }),
  columnHelper.accessor("due", {
    header: "Due",
    meta: { filter: { icon: "calendar-01", label: "Due", type: "date" } },
  }),
]);

export default function DataTableListExample() {
  const table = useDataTable({ columns, data: tasks });

  return (
    <div className="w-full max-w-2xl min-w-72 p-4">
      <DataTable table={table}>
        <DataTableToolbar>
          <DataTableSearch placeholder="Search tasks" />
          <DataTableFilters />
          <DataTableSort />
        </DataTableToolbar>
        <DataTableList<Task>>
          {(row) => (
            <>
              <DataTableSelectRow
                row={row}
                label={`Select ${row.original.title}`}
              />
              <ItemContent>
                <ItemTitle>{row.original.title}</ItemTitle>
                <ItemDescription>
                  {labelOf(statusOptions, row.original.status)} ·{" "}
                  {row.original.assignee} · due {row.original.due}
                </ItemDescription>
              </ItemContent>
              <Badge variant={priorityVariant[row.original.priority]}>
                {labelOf(priorityOptions, row.original.priority)}
              </Badge>
            </>
          )}
        </DataTableList>
        <DataTablePagination />
        <DataTableActionBar>
          <Button variant="ghost" size="sm">
            Assign
          </Button>
        </DataTableActionBar>
      </DataTable>
    </div>
  );
}
