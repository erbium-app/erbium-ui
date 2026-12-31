import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Breadcrumb } from "#components/breadcrumb";
import {
  Dialog,
  DialogContent,
  DialogPanel,
  DialogTitle,
} from "#components/dialog";
import { EditableLabel, EditableLabelGroup } from "#components/editable";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuList,
  MenuRenameItem,
  MenuTrigger,
} from "#components/menu";

const field = () => screen.queryByRole("textbox", { name: "Report name" });

const Report = () => {
  const [name, setName] = React.useState("Revenue");

  return (
    <EditableLabelGroup>
      <h1>
        <EditableLabel label="Report name" value={name} onRename={setName} />
      </h1>
      <Menu>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuList>
            <MenuRenameItem />
            <MenuItem>Archive</MenuItem>
          </MenuList>
        </MenuContent>
      </Menu>
    </EditableLabelGroup>
  );
};

const choose = async (item: string) => {
  await userEvent.click(screen.getByRole("button", { name: "Actions" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: item }));
  await waitFor(() => {
    expect(screen.queryByRole("menu")).toBeNull();
  });
};

describe(EditableLabel, () => {
  it("is plain text without onRename", () => {
    render(<EditableLabel value="Revenue" />);

    expect(screen.getByText("Revenue")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.querySelector("input")).toBeNull();
  });

  it("renames on a click and gives focus back to the name", async () => {
    render(<Report />);
    await userEvent.click(screen.getByRole("button", { name: "Revenue" }));
    await userEvent.keyboard("  Costs {Enter}");

    expect(field()).toBeNull();
    expect(screen.getByRole("heading").textContent).toBe("Costs");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Costs" })
    );
  });

  it("renames from the menu of its group, which leaves focus to the field", async () => {
    render(<Report />);
    await choose("Rename");

    expect(field()).not.toBeNull();
    expect(document.activeElement).toBe(field());
  });

  it("leaves the menu its own focus return for other items", async () => {
    render(<Report />);
    await choose("Archive");

    await waitFor(() => {
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "Actions" })
      );
    });
  });

  it("keeps a dialog around it open on Escape", async () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();

    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogPanel>
          <DialogContent>
            <DialogTitle>Report</DialogTitle>
            <Report />
          </DialogContent>
        </DialogPanel>
      </Dialog>
    );
    await userEvent.click(screen.getByRole("button", { name: "Revenue" }));
    await userEvent.keyboard("Costs{Escape}");

    expect(field()).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();

    await userEvent.keyboard("{Escape}");

    expect(onOpenChange).toHaveBeenCalledOnce();
  });

  it("keeps the menu around it from opening over the text", async () => {
    const onContextMenu = vi.fn<() => void>();
    const onTouchStart = vi.fn<() => void>();

    render(
      <div onContextMenu={onContextMenu} onTouchStart={onTouchStart}>
        <Report />
      </div>
    );
    await userEvent.click(screen.getByRole("button", { name: "Revenue" }));
    const input = field();

    if (input === null) {
      throw new Error("The label has no field.");
    }

    fireEvent.contextMenu(input);
    fireEvent.touchStart(input);

    expect(onContextMenu).not.toHaveBeenCalled();
    expect(onTouchStart).not.toHaveBeenCalled();
  });
});

describe(Breadcrumb, () => {
  it("renames the current page", async () => {
    const onRename = vi.fn<(name: string) => void>();
    render(
      <Breadcrumb
        items={[{ label: "Reports", href: "/reports" }]}
        currentPage="Revenue"
        onRename={onRename}
      />
    );
    await userEvent.click(screen.getByRole("button", { name: "Revenue" }));
    await userEvent.keyboard("Costs{Enter}");

    expect(onRename.mock.calls).toStrictEqual([["Costs"]]);
  });
});
