import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { ChipLabel } from "#components/chip";
import {
  isStackedDrop,
  Workspace,
  WorkspaceTab,
  WorkspaceTabClose,
} from "#components/workspace";
import type { WorkspaceProps } from "#components/workspace";

const renderWorkspace = (props: Partial<WorkspaceProps> = {}) =>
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
        <WorkspaceTab {...tabProps}>
          <ChipLabel>{tab.title}</ChipLabel>
          <WorkspaceTabClose />
        </WorkspaceTab>
      )}
      renderTabContent={(tab) => `Page ${tab.title}`}
      {...props}
    />
  );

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
