import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { ContextMenu, ContextMenuTrigger } from "#components/context-menu";
import {
  isExtraPaneDrop,
  isStackedDrop,
  Workspace,
  WorkspaceTab,
  WorkspaceTabClose,
  WorkspaceTabCloseItem,
  WorkspaceTabCloseOthersItem,
  WorkspaceTabMenuContent,
  WorkspaceTabMoveToSideItem,
  WorkspaceTabRenameItem,
  WorkspaceTabTitle,
  WorkspaceTabTrigger,
} from "#components/workspace";
import type { WorkspaceProps } from "#components/workspace";

const renderWorkspace = (
  props: Partial<React.ComponentProps<typeof Workspace>> = {}
) =>
  render(
    <Workspace
      defaultModel={{
        version: 1,
        root: {
          type: "tabset",
          tabs: [
            { id: "one", title: "One", data: null },
            { id: "two", title: "Two", data: null },
          ],
        },
      }}
      renderTab={(tab, tabProps) => (
        <WorkspaceTab tab={tab}>
          <ContextMenu>
            <ContextMenuTrigger render={<WorkspaceTabTrigger {...tabProps} />}>
              <WorkspaceTabTitle />
              <WorkspaceTabClose />
            </ContextMenuTrigger>
            <WorkspaceTabMenuContent>
              <WorkspaceTabRenameItem />
              <WorkspaceTabMoveToSideItem />
              <WorkspaceTabCloseItem />
              <WorkspaceTabCloseOthersItem />
            </WorkspaceTabMenuContent>
          </ContextMenu>
        </WorkspaceTab>
      )}
      renderTabContent={(tab) => `Page ${tab.title}`}
      {...props}
    />
  );

const chooseFromMenu = async (name: RegExp, row: string) => {
  fireEvent.contextMenu(screen.getByRole("tab", { name }));
  await screen.findByRole("menu");
  await userEvent.click(screen.getByRole("menuitem", { name: row }));
};

const paneOf = (id: string, ...tabs: string[]) => ({
  id,
  type: "tabset" as const,
  tabs: tabs.map((tab) => ({ id: tab, data: {} })),
});

const twoPanes = {
  version: 1 as const,
  root: {
    type: "split" as const,
    id: "split",
    orientation: "horizontal" as const,
    children: [paneOf("start", "one", "two"), paneOf("end", "three")],
  },
};

const drop = (tab: string, tabsetId: string, region: "center" | "right") =>
  isExtraPaneDrop({
    model: twoPanes,
    source: "local",
    tab: { id: tab, data: {} },
    target: { tabsetId, region },
  });

describe(Workspace, () => {
  afterEach(cleanup);

  it("selects the tab that is clicked", async () => {
    renderWorkspace();
    const second = screen.getByRole("tab", { name: /Two/u });

    await userEvent.click(second);

    expect(second.getAttribute("aria-selected")).toBe("true");
  });

  it("closes a tab from its button without selecting it", async () => {
    renderWorkspace();

    await userEvent.click(screen.getByRole("button", { name: "Close Two" }));

    expect(screen.queryByRole("tab", { name: /Two/u })).toBeNull();
    expect(
      screen.getByRole("tab", { name: /One/u }).getAttribute("aria-selected")
    ).toBe("true");
  });

  it("keeps the selected tab's face under the pointer", () => {
    renderWorkspace();

    // Only an unselected tab drops the chip's own hover fill.
    expect(screen.getByRole("tab", { name: /One/u }).className).not.toContain(
      "hover:bg-transparent"
    );
    expect(screen.getByRole("tab", { name: /Two/u }).className).toContain(
      "hover:bg-transparent"
    );
  });

  it("shows the leading control in the first pane only", async () => {
    renderWorkspace({ leading: <button type="button">Sidebar</button> });
    await chooseFromMenu(/Two/u, "Move to the side");

    const hidden =
      "[data-split]>:not(:first-child) [data-slot=workspace-leading]";

    const slots = [
      ...document.querySelectorAll("[data-slot=workspace-leading]"),
    ];

    expect(slots.map((slot) => slot.matches(hidden))).toStrictEqual([
      false,
      true,
    ]);
  });

  it("refuses a drop that would open a third pane", () => {
    expect(drop("one", "end", "right")).toBeTruthy();
    expect(drop("one", "end", "center")).toBeFalsy();
    // A pane's only tab takes its pane with it, so the panes can swap sides.
    expect(drop("three", "start", "right")).toBeFalsy();
  });

  it("moves to the other pane rather than opening a third", async () => {
    renderWorkspace();
    await chooseFromMenu(/Two/u, "Move to the side");
    await chooseFromMenu(/Two/u, "Move to the side");

    expect(document.querySelectorAll("[data-tabset-id]")).toHaveLength(1);
  });

  it("stops counting a closed tab as one while it leaves", async () => {
    renderWorkspace();
    const closed = screen.getByRole("tab", { name: /Two/u });

    await userEvent.click(screen.getByRole("button", { name: "Close Two" }));

    expect(Object.hasOwn(closed.dataset, "tab")).toBeFalsy();
    expect(Object.hasOwn(screen.getByRole("tab").dataset, "tab")).toBeTruthy();
  });

  it("lets the model change be refused", async () => {
    const onBeforeModelChange = vi.fn<
      NonNullable<WorkspaceProps["onBeforeModelChange"]>
    >(() => false);

    renderWorkspace({ onBeforeModelChange });

    await userEvent.click(screen.getByRole("button", { name: "Close Two" }));

    expect(onBeforeModelChange).toHaveBeenCalledWith(
      expect.objectContaining({ reason: "close" })
    );
    expect(screen.getByRole("tab", { name: /Two/u })).toBeTruthy();
  });

  it("does not render a page again when its tab is returned to", async () => {
    const renderTabContent = vi.fn<WorkspaceProps["renderTabContent"]>(
      (tab) => `Page ${tab.title}`
    );

    renderWorkspace({ renderTabContent });

    expect(renderTabContent).toHaveBeenCalledTimes(2);

    await userEvent.click(screen.getByRole("tab", { name: /Two/u }));
    await userEvent.click(screen.getByRole("tab", { name: /One/u }));

    expect(renderTabContent).toHaveBeenCalledTimes(2);
  });

  it("renames a tab from its menu and returns focus to it", async () => {
    renderWorkspace();

    await chooseFromMenu(/One/u, "Rename");
    const field = await screen.findByRole("textbox", { name: "Tab name" });
    await waitFor(() => {
      expect(document.activeElement).toBe(field);
    });
    await userEvent.keyboard("Draft{Enter}");

    const renamed = screen.getByRole("tab", { name: /Draft/u });

    expect(screen.queryByRole("textbox")).toBeNull();
    expect(document.activeElement).toBe(renamed);
  });

  it("keeps the name when renaming is escaped", async () => {
    renderWorkspace();

    await userEvent.dblClick(screen.getByText("One"));
    await userEvent.keyboard("Draft{Escape}");

    expect(screen.getByRole("tab", { name: /One/u })).toBeTruthy();
  });

  it("renames the focused tab with F2", async () => {
    renderWorkspace();
    screen.getByRole("tab", { name: /One/u }).focus();

    await userEvent.keyboard("{F2}Draft{Enter}");

    expect(document.activeElement).toBe(
      screen.getByRole("tab", { name: /Draft/u })
    );
  });

  it("asks before a close from the menu", async () => {
    const onBeforeModelChange = vi.fn<
      NonNullable<WorkspaceProps["onBeforeModelChange"]>
    >(() => false);

    renderWorkspace({ onBeforeModelChange });

    await chooseFromMenu(/Two/u, "Close");

    expect(onBeforeModelChange).toHaveBeenCalledWith(
      expect.objectContaining({ reason: "close" })
    );
    expect(screen.getByRole("tab", { name: /Two/u })).toBeTruthy();
  });

  it("closes the other tabs of the pane", async () => {
    renderWorkspace();

    await chooseFromMenu(/Two/u, "Close others");

    expect(screen.getAllByRole("tab")).toHaveLength(1);
    expect(screen.getByRole("tab", { name: /Two/u })).toBeTruthy();
  });

  it("moves a tab into a pane of its own", async () => {
    renderWorkspace();

    await chooseFromMenu(/Two/u, "Move to the side");

    expect(screen.getAllByRole("tablist")).toHaveLength(2);
  });

  it("refuses only drops that would stack panes", () => {
    expect(
      isStackedDrop({ target: { tabsetId: "a", region: "top" } })
    ).toBeTruthy();
    expect(isStackedDrop({ target: { edge: "bottom" } })).toBeTruthy();
    expect(
      isStackedDrop({ target: { tabsetId: "a", region: "left" } })
    ).toBeFalsy();
    expect(isStackedDrop({ target: { tabsetId: "a", index: 0 } })).toBeFalsy();
  });
});
