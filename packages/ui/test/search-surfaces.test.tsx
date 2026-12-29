import { fireEvent, render, screen } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "#components/combobox";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "#components/command";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuList,
  MenuSearch,
  MenuTrigger,
} from "#components/menu";
import { SubItem, SubItems } from "#components/sub-item";

const highlights = new Map<string, Set<Range>>();

const marked = () => [...(highlights.get("search-match") ?? [])].map(String);

const names = (role: string) =>
  screen.getAllByRole(role).map((row) => row.textContent);

const type = (field: HTMLElement, value: string) => {
  fireEvent.change(field, { target: { value } });
};

describe("a search field", () => {
  beforeEach(() => {
    Object.assign(Element.prototype, {
      getAnimations: () => [],
      scrollIntoView: () => {},
    });
    vi.stubGlobal("CSS", { highlights });
    vi.stubGlobal("Highlight", Set);
  });

  afterEach(() => {
    highlights.clear();
  });

  it("marks the words it filtered a command list by, in any order", async () => {
    render(
      <Command items={["Open settings", "Close tab"]}>
        <CommandInput aria-label="Search" />
        <CommandList>
          {(item: string) => (
            <CommandItem key={item} value={item}>
              {item}
            </CommandItem>
          )}
        </CommandList>
      </Command>
    );

    type(screen.getByRole("combobox"), "set open");
    await Promise.resolve();

    expect(names("option")).toStrictEqual(["Open settings"]);
    expect(marked()).toStrictEqual(["Open", "set"]);
  });

  it("marks what it filtered a menu by", async () => {
    render(
      <Menu searchable defaultOpen>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuSearch />
          <MenuList>
            <MenuItem>Rename chat</MenuItem>
            <MenuItem>Delete</MenuItem>
          </MenuList>
        </MenuContent>
      </Menu>
    );

    type(screen.getByLabelText("Search actions"), "chat ren");

    await expect.poll(() => names("menuitem")).toStrictEqual(["Rename chat"]);

    expect(marked()).toStrictEqual(["Ren", "chat"]);
  });

  it("marks what was typed in a combobox, not the choice it holds", async () => {
    render(
      <Combobox items={["Berlin", "Bern"]} defaultValue="Berlin" defaultOpen>
        <ComboboxInput aria-label="City" />
        <ComboboxContent>
          <ComboboxList>
            {(item: string) => (
              <ComboboxItem key={item} value={item}>
                {item}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    );

    expect(marked()).toStrictEqual([]);

    type(screen.getByLabelText("City"), "ern");
    await Promise.resolve();

    expect(names("option")).toStrictEqual(["Bern"]);
    expect(marked()).toStrictEqual(["ern"]);
  });

  it("keeps a sub-item an option that the keyboard reaches", () => {
    const open = vi.fn<() => void>();

    render(
      <Command filter={null} items={[{ items: ["Dialog", "Focus"] }]}>
        <CommandInput aria-label="Search" />
        <CommandList>
          {({ items }: { items: string[] }) => (
            <CommandGroup key="dialog" items={items}>
              <CommandItem value="Dialog">Dialog</CommandItem>
              <SubItems aria-label="On Dialog">
                <SubItem render={<CommandItem value="Focus" onClick={open} />}>
                  Focus
                </SubItem>
              </SubItems>
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    );

    const row = screen.getByRole("option", { name: "Focus" });

    expect(
      screen.getByRole("group", { name: "On Dialog" }).contains(row)
    ).toBeTruthy();
    // Rows size the svgs this matches as icons, which would crop the line.
    expect(row.querySelector("svg:not([class*='size-'])")).toBeNull();
    // The line runs on past a row by this attribute, and the row keeps its own slot.
    expect(row.dataset).toMatchObject({ slot: "command-item", subItem: "" });
    expect(
      row.querySelector('[data-slot="sub-item-connector"]')
    ).not.toBeNull();

    fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });

    expect(open).toHaveBeenCalledOnce();
  });
});
