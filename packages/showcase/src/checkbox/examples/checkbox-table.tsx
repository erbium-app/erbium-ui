import {
  DataTable,
  DataTableContent,
  dataTableSelectColumn,
  DataTableSelectRow,
} from "@erbium/ui/blocks/data-table";
import {
  createDataTableColumnHelper,
  useDataTable,
} from "@erbium/ui/hooks/use-data-table";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

const tableData: User[] = [
  {
    email: "sarah.chen@example.com",
    id: "1",
    name: "Sarah Chen",
    role: "Admin",
  },
  {
    email: "marcus.rodriguez@example.com",
    id: "2",
    name: "Marcus Rodriguez",
    role: "User",
  },
  {
    email: "priya.patel@example.com",
    id: "3",
    name: "Priya Patel",
    role: "User",
  },
  {
    email: "david.kim@example.com",
    id: "4",
    name: "David Kim",
    role: "Editor",
  },
];

const columnHelper = createDataTableColumnHelper<User>();

const columns = columnHelper.columns([
  // Selects with Shift and by dragging too. The label names the row to screen readers.
  dataTableSelectColumn<User>({
    cell: ({ row }) => (
      <DataTableSelectRow row={row} label={`Select ${row.original.name}`} />
    ),
  }),
  columnHelper.accessor("name", {
    cell: (info) => <span className="font-medium">{info.getValue()}</span>,
    header: "Name",
  }),
  columnHelper.accessor("email", { header: "Email", size: 220 }),
  columnHelper.accessor("role", { header: "Role", size: 96 }),
]);

export default function CheckboxInTableExample() {
  const table = useDataTable({
    columns,
    data: tableData,
    enableHiding: false,
    enableSorting: false,
    initialState: { rowSelection: { "1": true } },
    paginated: false,
  });

  return (
    <DataTable table={table}>
      <DataTableContent />
    </DataTable>
  );
}
