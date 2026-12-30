import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

import {
  DataTable,
  DataTableActionBar,
  dataTableActionsColumn,
  DataTableContent,
  DataTableFilters,
  DataTablePagination,
  DataTableSearch,
  dataTableSelectColumn,
  DataTableSelectRow,
  DataTableViewOptions,
} from "#blocks/data-table";
import { DataTableList } from "#blocks/data-table-list";
import { DataTableSort } from "#blocks/data-table-sort";
import {
  createDataTableColumnHelper,
  useDataTable,
  useDataTableQuery,
} from "#hooks/use-data-table";
import type { DataTableOptions } from "#hooks/use-data-table";
import { useDataTableLayout } from "#hooks/use-data-table-layout";

interface Person {
  id: string;
  name: string;
  priority: string;
  total: number;
}

const column = createDataTableColumnHelper<Person>();

const renderPriority = vi.fn<(value: string) => void>();

const PriorityCell = ({ value }: { value: string }) => {
  renderPriority(value);

  return <b>{value}</b>;
};

const columns = column.columns([
  dataTableSelectColumn<Person>(),
  column.accessor("name", { header: "Name" }),
  column.accessor("priority", {
    cell: ({ getValue }) => <PriorityCell value={getValue()} />,
    header: "Priority",
    meta: {
      filter: {
        label: "Priority",
        options: [
          { label: "High", value: "High" },
          { label: "Low", value: "Low" },
        ],
        type: "option",
      },
    },
  }),
  column.accessor("total", { header: "Total", size: 104 }),
]);

const actionColumns = column.columns([
  column.accessor("name", { header: "Name" }),
  dataTableActionsColumn<Person>({
    cell: ({ row }) => <button type="button">Open {row.id}</button>,
  }),
]);

const people = (count: number): Person[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `p${index + 1}`,
    name: `Person ${index + 1}`,
    priority: index % 2 === 0 ? "High" : "Low",
    total: index + 1,
  }));

const sixPeople = people(6);

type Options = Partial<DataTableOptions<Person>>;

const Example = ({
  children,
  onRowClick,
  layoutKey = "unused",
  ...options
}: Options & {
  children?: React.ReactNode;
  layoutKey?: string;
  onRowClick?: () => void;
}) => {
  const table = useDataTable({ columns, data: sixPeople, ...options });
  useDataTableLayout(table, layoutKey);

  return (
    <DataTable table={table} onRowClick={onRowClick}>
      {children ?? <DataTableContent />}
      <DataTablePagination />
      <DataTableActionBar />
    </DataTable>
  );
};

const PeopleList = () => (
  <DataTableList<Person>>
    {(row) => (
      <>
        <DataTableSelectRow row={row} label={`Select ${row.original.name}`} />
        <span>{row.original.name}</span>
      </>
    )}
  </DataTableList>
);

/** Whether each row is selected, in the order they are drawn. */
const selection = () =>
  screen
    .getAllByRole("checkbox", { name: /^Select (?:row|Person)/u })
    .map((checkbox) => checkbox.getAttribute("aria-checked") === "true");

const rowCheckbox = (index: number) => {
  const checkbox = screen
    .getAllByRole("checkbox", { name: /^Select (?:row|Person)/u })
    .at(index);

  if (checkbox === undefined) {
    throw new Error(`There is no row ${index}.`);
  }

  return checkbox;
};

const names = () =>
  screen.queryAllByText(/^Person \d+$/u).map((name) => name.textContent);

const press = (element: Element) => {
  fireEvent.pointerDown(element, { button: 0, pointerType: "mouse" });
};

const dragOver = (element: Element) => {
  fireEvent.pointerOver(element, { buttons: 1 });
};

const server: Options = { mode: "server", rowCount: 30 };

const Failed = () => {
  const table = useDataTable<Person>({
    ...server,
    columns,
    error: new Error("Offline"),
    sampleData: sixPeople,
  });

  return (
    <DataTable table={table}>
      <DataTableContent />
    </DataTable>
  );
};

const Waiting = () => {
  const table = useDataTable<Person>({
    ...server,
    columns,
    isFetching: true,
  });

  return (
    <DataTable table={table}>
      <DataTableContent />
      <DataTablePagination />
    </DataTable>
  );
};

const Paged = ({ isFetching }: { isFetching: boolean }) => {
  const [query, setQuery] = useDataTableQuery({ columns });

  return (
    <Example
      {...server}
      data={people(10)}
      isFetching={isFetching}
      query={query}
      onQueryChange={setQuery}
    />
  );
};

const openMenu = async (
  user: ReturnType<typeof userEvent.setup>,
  name: string,
  item: string
) => {
  await user.click(screen.getByRole("button", { name }));
  await user.click(await screen.findByRole("menuitem", { name: item }));
};

const WithActions = () => {
  const table = useDataTable({
    columns: actionColumns,
    data: sixPeople,
  });

  return (
    <DataTable table={table}>
      <DataTableContent />
    </DataTable>
  );
};

const headers = () =>
  screen.getAllByRole("columnheader").map((header) => header.textContent);

describe(DataTableContent, () => {
  it("holds the total of its column sizes", () => {
    render(<Example />);

    expect(screen.getByRole("table").style.minWidth).toBe("444px");
  });

  it("names rows by their first data column and truncates plain values", () => {
    render(<Example />);

    expect(
      screen.getByRole("rowheader", { name: "Person 1" }).firstChild
    ).toHaveProperty("dataset.slot", "truncate");
    expect(
      screen.getAllByRole("cell", { name: "High" })[0]?.firstChild
    ).toHaveProperty("tagName", "B");
  });

  it("renders only the row whose selection changes", async () => {
    const user = userEvent.setup();
    render(<Example />);
    renderPriority.mockClear();
    await user.click(rowCheckbox(1));

    expect(selection()).toStrictEqual([
      false,
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(
      new Set(renderPriority.mock.calls.map(([value]) => value))
    ).toStrictEqual(new Set(["Low"]));
  });

  it("opens a row from its text, and not from around its checkbox", async () => {
    const user = userEvent.setup();
    const open = vi.fn<() => void>();
    render(<Example onRowClick={open} />);
    const cell = rowCheckbox(0).closest("td");
    await user.click(cell ?? document.body);
    await user.click(rowCheckbox(0));

    expect(open).not.toHaveBeenCalled();

    await user.click(screen.getByText("Person 1"));

    expect(open).toHaveBeenCalledOnce();
  });
});

describe("selection", () => {
  it.each([
    ["a table", <DataTableContent key="table" />],
    ["a list", <PeopleList key="list" />],
  ])("selects a range with Shift in %s", async (_, view) => {
    const user = userEvent.setup();
    render(<Example>{view}</Example>);
    await user.click(rowCheckbox(1));
    await user.keyboard("{Shift>}");
    await user.click(rowCheckbox(4));
    await user.keyboard("{/Shift}");

    expect(selection()).toStrictEqual([false, true, true, true, true, false]);
  });

  it.each([
    ["a table", <DataTableContent key="table" />],
    ["a list", <PeopleList key="list" />],
  ])("selects the rows a drag crosses in %s", (_, view) => {
    render(
      <Example enableRowSelection={(row) => row.id !== "p3"}>{view}</Example>
    );
    press(rowCheckbox(0));
    dragOver(screen.getByText("Person 5"));

    expect(selection()).toStrictEqual([true, true, false, true, true, false]);

    dragOver(screen.getByText("Person 2"));

    expect(selection()).toStrictEqual([true, true, false, false, false, false]);
  });

  it("does not start a drag on the rest of the row", () => {
    render(<Example />);
    press(screen.getByText("Person 1"));
    dragOver(screen.getByText("Person 4"));

    expect(selection()).not.toContain(true);
  });

  it("clears on Escape and forgets rows that are gone", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Example />);
    await user.click(screen.getByRole("checkbox", { name: /all rows/u }));

    expect(screen.getByText("6 of 6 selected")).toBeDefined();

    rerender(<Example data={people(2)} />);

    expect(screen.getByText("2 of 2 selected")).toBeDefined();

    rowCheckbox(0).focus();
    await user.keyboard("{Escape}");

    expect(selection()).not.toContain(true);
    expect(screen.queryByRole("toolbar", { name: "Selected rows" })).toBeNull();
  });
});

describe(DataTableList, () => {
  it("draws the same rows as a list, searched, filtered and sorted", async () => {
    const user = userEvent.setup();

    render(
      <Example>
        <DataTableSearch />
        <DataTableFilters />
        <DataTableSort />
        <PeopleList />
      </Example>
    );

    expect(screen.getAllByRole("listitem").length).toBeGreaterThanOrEqual(6);

    await user.click(screen.getByRole("button", { name: "Sort" }));
    await user.click(screen.getByRole("button", { name: "Add a column" }));
    await user.click(await screen.findByRole("menuitem", { name: "Total" }));
    await user.click(
      await screen.findByRole("button", { name: /^Total: ascending/u })
    );

    expect(names()[0]).toBe("Person 6");

    await user.type(screen.getByRole("searchbox"), "Person 2");

    await waitFor(() => {
      expect(names()).toStrictEqual(["Person 2"]);
    });
  });
});

describe("the state of the request", () => {
  it("keeps the rows under an error and asks again", async () => {
    const user = userEvent.setup();
    const retry = vi.fn<() => void>();

    render(
      <Example {...server} error={new Error("Offline")} onRetry={retry} />
    );

    expect(screen.getByRole("alert").textContent).toContain("Offline");
    expect(names()).toHaveLength(6);

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(retry).toHaveBeenCalledOnce();
  });

  it("shows the error in place of rows that never loaded", () => {
    render(<Failed />);

    expect(screen.getByRole("alert")).toBeDefined();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("draws rows to wait on without sample data", () => {
    const { container } = render(<Waiting />);

    expect(container.querySelectorAll("tbody > tr")).toHaveLength(10);
    expect(container.textContent).not.toContain("No rows yet");
  });

  it("dims the rows only while another query is answered", async () => {
    const user = userEvent.setup();

    const { container, rerender } = render(<Paged isFetching={false} />);
    const busy = () => container.querySelector('[aria-busy="true"]');
    rerender(<Paged isFetching />);

    expect(busy()).toBeNull();

    await user.click(screen.getByRole("button", { name: /next/iu }));

    expect(busy()).not.toBeNull();

    rerender(<Paged isFetching={false} />);

    expect(busy()).toBeNull();
  });

  it("steps through pages without a total", async () => {
    const user = userEvent.setup();

    render(<Example mode="server" data={people(10)} />);

    expect(screen.getByText("Page 1")).toBeDefined();

    await user.click(screen.getByRole("button", { name: /next/iu }));

    expect(screen.getByText("Page 2")).toBeDefined();
  });
});

describe("columns", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("moves and pins from the header", async () => {
    const user = userEvent.setup();
    render(<Example enableColumnMoving enableColumnPinning />);
    await openMenu(user, "Name", "Move right");

    expect(headers()).toStrictEqual(["", "Priority", "Name", "Total"]);

    await openMenu(user, "Total", "Pin to the left");

    expect(headers()).toStrictEqual(["Total", "", "Priority", "Name"]);
    expect(
      screen.getByRole("columnheader", { name: "Total" }).style.insetInlineStart
    ).toBe("var(--column-0)");
  });

  it("keeps focus in the header when a column is hidden", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await openMenu(user, "Priority", "Hide column");

    expect(headers()).toStrictEqual(["", "Name", "Total"]);

    await waitFor(() => {
      expect(document.activeElement?.textContent).toBe("Total");
    });
  });

  it("remembers the layout, and resets it", async () => {
    const user = userEvent.setup();

    const example = (
      <Example enableColumnMoving layoutKey="people">
        <DataTableViewOptions />
        <DataTableContent />
      </Example>
    );

    const { unmount } = render(example);
    await openMenu(user, "Name", "Move right");
    await openMenu(user, "Total", "Hide column");

    await waitFor(() => {
      expect(localStorage.getItem("people")).toContain('"total":false');
    });

    unmount();
    render(example);

    expect(headers()).toStrictEqual(["", "Priority", "Name"]);

    await openMenu(user, "View", "Reset columns");

    expect(headers()).toStrictEqual(["", "Name", "Priority", "Total"]);
  });

  it("resizes with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<Example enableColumnResizing />);
    const handle = screen.getByRole("separator", { name: "Resize Total" });
    handle.focus();
    await user.keyboard("{ArrowRight}");

    expect(handle.getAttribute("aria-valuenow")).toBe("120");
    expect(screen.queryByRole("separator", { name: /select/u })).toBeNull();
  });

  it("keeps the drawn widths when a column is dragged wider", () => {
    const measure = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue(new DOMRect(0, 0, 200, 40));

    render(<Example enableColumnResizing />);
    const handle = screen.getByRole("separator", { name: "Resize Total" });
    fireEvent.mouseDown(handle, { clientX: 0 });
    fireEvent.mouseMove(document, { clientX: 50 });
    fireEvent.mouseUp(document, { clientX: 50 });
    measure.mockRestore();

    expect(handle.getAttribute("aria-valuenow")).toBe("250");
    expect(screen.getByRole("table").style.width).toBe("850px");
  });

  it("ignores a saved layout it cannot read", () => {
    localStorage.setItem("people", '{"columnOrder":3}');
    render(<Example layoutKey="people" />);

    expect(headers()).toStrictEqual(["", "Name", "Priority", "Total"]);
  });

  it("draws an actions column from its cell", () => {
    render(<WithActions />);

    expect(screen.getByRole("columnheader", { name: "Actions" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Open p1" })).toBeDefined();
  });
});
