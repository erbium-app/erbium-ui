import {
  DataTable,
  DataTableContent,
  DataTablePagination,
  DataTableToolbar,
  DataTableViewOptions,
} from "@erbium/ui/blocks/data-table";
import { useDataTable } from "@erbium/ui/hooks/use-data-table";
import { useDataTableLayout } from "@erbium/ui/hooks/use-data-table-layout";

import { invoiceColumns, invoiceSorting, invoices } from "#data-table/helpers";

export default function DataTableColumnsExample() {
  const table = useDataTable({
    columns: invoiceColumns,
    data: invoices,
    defaultSorting: invoiceSorting,
    enableColumnMoving: true,
    enableColumnPinning: true,
    enableColumnResizing: true,
    initialState: { columnPinning: { end: [], start: ["select", "id"] } },
  });

  // This browser remembers the order, widths, pins and hidden columns.
  useDataTableLayout(table, "example-invoice-columns");

  return (
    <div className="w-full max-w-xl min-w-72 p-4">
      <DataTable table={table}>
        <DataTableToolbar>
          <DataTableViewOptions />
        </DataTableToolbar>
        <DataTableContent viewportClassName="max-h-96" />
        <DataTablePagination />
      </DataTable>
    </div>
  );
}
