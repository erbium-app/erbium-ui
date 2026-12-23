// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { ModelSelector } from "./model-selector";

describe(ModelSelector, () => {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = vi.fn<() => void>();
        unobserve = vi.fn<() => void>();
        disconnect = vi.fn<() => void>();
      }
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("searches and selects a model with reasoning effort", async () => {
    render(<ModelSelector />);

    const trigger = screen.getByRole("combobox", { name: "Model" });

    expect(trigger.textContent).toContain("DeepSeek V4.1 Flash 1214");
    expect(trigger.textContent).toContain("High");
    expect(trigger.textContent).toContain("Free");

    fireEvent.click(trigger);

    const search = await screen.findByRole("searchbox", {
      name: "Search models",
    });

    expect(screen.getByText("Recent")).toBeTruthy();

    fireEvent.change(search, { target: { value: "Claude Fable" } });

    await waitFor(() => {
      expect(screen.queryByRole("option", { name: "GPT-5.2 High" })).toBeNull();
    });

    const max = screen.getByRole("radio", { name: "Max" });

    fireEvent.click(max);

    await waitFor(() => {
      expect(max.getAttribute("aria-checked")).toBe("true");
    });

    expect(
      screen.getByRole("searchbox", { name: "Search models" })
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("option", { name: "Claude Fable 5.2 Fast Medium" })
    );

    await waitFor(() => {
      expect(trigger.textContent).toContain("Claude Fable 5.2 Fast");
      expect(trigger.textContent).toContain("Max");
      expect(trigger.textContent).not.toContain("Free");
    });
  });
});
