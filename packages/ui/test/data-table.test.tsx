import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { DataTable, DataTableContent } from "#blocks/data-table";
import {
  createDataTableColumnHelper,
  useDataTable,
  useDataTableQuery,
} from "#hooks/use-data-table";

interface Row {
  name: string;
  priority: string;
  total: number;
}

const column = createDataTableColumnHelper<Row>();

const boldCell = ({ getValue }: { getValue: () => string }) => (
  <b>{getValue()}</b>
);

const rows: Row[] = [{ name: "Ada", priority: "Medium", total: 1 }];

const Example = ({ totalSize }: { totalSize?: number }) => {
  const [query, setQuery] = useDataTableQuery({ columns: [] });

  const table = useDataTable({
    columns: column.columns([
      column.accessor("name", { header: "Name" }),
      column.accessor("priority", {
        cell: boldCell,
        header: "Priority",
      }),
      column.accessor("total", {
        header: "Total",
        ...(totalSize !== undefined && { size: totalSize }),
      }),
    ]),
    data: rows,
    onQueryChange: setQuery,
    query,
  });

  return (
    <DataTable table={table}>
      <DataTableContent />
    </DataTable>
  );
};

describe(DataTableContent, () => {
  it("holds the total of its column sizes", () => {
    render(<Example totalSize={104} />);

    expect(screen.getByRole("table").style.minWidth).toBe("404px");
  });

  it("truncates plain values and leaves a custom cell as is", () => {
    render(<Example />);

    expect(screen.getByRole("cell", { name: "Ada" }).firstChild).toHaveProperty(
      "dataset.slot",
      "truncate"
    );
    expect(
      screen.getByRole("cell", { name: "Medium" }).firstChild
    ).toHaveProperty("tagName", "B");
  });
});
