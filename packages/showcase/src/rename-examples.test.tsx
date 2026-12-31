// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vite-plus/test";

import AppShellExample from "#app-shell/examples/app-shell-demo";
import RowMenusExample from "#sidebar/variants/row-menus";

// jsdom has neither observer, and nothing here depends on what they report.
class Observer {
  disconnect = vi.fn<() => void>();
  observe = vi.fn<() => void>();
  unobserve = vi.fn<() => void>();
}

const rename = async (row: HTMLElement, name: string) => {
  await userEvent.click(
    within(row).getByRole("button", { name: /More actions/u })
  );
  await userEvent.click(
    await screen.findByRole("menuitem", { name: "Rename" })
  );
  await userEvent.keyboard(`${name}{Enter}`);
};

const rowOf = (element: HTMLElement) => {
  const row = element.closest<HTMLElement>("li");

  if (row === null) {
    throw new Error("The name is not in a row.");
  }

  return row;
};

describe("Rename in the sidebar examples", () => {
  beforeAll(() => {
    vi.stubGlobal("IntersectionObserver", Observer);
    vi.stubGlobal("ResizeObserver", Observer);
    vi.stubGlobal("scrollTo", vi.fn<() => void>());
    vi.stubGlobal(
      "matchMedia",
      vi.fn<(query: string) => object>((media) => ({
        media,
        addEventListener: vi.fn<() => void>(),
        matches: false,
        removeEventListener: vi.fn<() => void>(),
      }))
    );
    Object.defineProperty(Element.prototype, "getAnimations", {
      configurable: true,
      value: () => [],
    });
  });

  afterEach(cleanup);

  it.each(["Action and menu", "Separate context menu"])(
    "renames the row %s of the row actions example",
    async (name) => {
      render(<RowMenusExample />);
      await rename(rowOf(screen.getByRole("button", { name })), "Roadmap");

      expect(screen.getByRole("button", { name: "Roadmap" })).not.toBeNull();
      expect(screen.queryByText(name)).toBeNull();
    }
  );

  it("renames the open project of the app shell example everywhere", async () => {
    render(<AppShellExample />);
    await screen.findByText(
      "Atlas redesign is on track.",
      {},
      { timeout: 3000 }
    );
    await rename(
      rowOf(screen.getByRole("link", { name: "Atlas redesign" })),
      "Orbit"
    );

    // The row changes at once, before the loaders are done.
    expect(screen.getByRole("link", { name: "Orbit" })).not.toBeNull();

    await screen.findByText("Orbit is on track.");

    expect(screen.queryByText("Atlas redesign")).toBeNull();
  });
});
