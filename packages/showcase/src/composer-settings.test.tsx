// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { ComputerSelect } from "#composer/examples/computer-select";
import { ModelSelect, EffortSelect } from "#composer/examples/model-select";

vi.stubGlobal(
  "ResizeObserver",
  class {
    observe = vi.fn<() => void>();
    unobserve = vi.fn<() => void>();
    disconnect = vi.fn<() => void>();
  }
);

Reflect.set(Element.prototype, "scrollIntoView", vi.fn<() => void>());

describe("composer examples", () => {
  afterEach(() => {
    cleanup();
  });

  const models = [
    { label: "Swift", provider: "Direct", value: "direct/swift" },
    { label: "Swift", provider: "Relay", value: "relay/swift" },
    {
      label: "Deep",
      provider: "Direct",
      value: "direct/deep",
      disabled: true,
      detail: "Offline",
    },
  ];

  describe("composer settings", () => {
    it("searches by provider and reports the full route without changing a controlled choice", async () => {
      const change = vi.fn<(value: string) => void>();
      render(
        <ModelSelect items={models} value={null} onValueChange={change} />
      );
      const trigger = screen.getByRole("combobox", { name: "Model" });
      fireEvent.click(trigger);
      const input = await screen.findByRole("searchbox");

      expect(screen.getByText("Direct")).not.toBeNull();
      expect(screen.getByText("Relay")).not.toBeNull();

      fireEvent.click(screen.getByText("Offline"));

      expect(change).not.toHaveBeenCalled();

      fireEvent.change(input, { target: { value: "relay" } });
      await waitFor(() => {
        expect(screen.getAllByRole("option")).toHaveLength(1);
      });
      fireEvent.click(screen.getByRole("option"));

      expect(change).toHaveBeenCalledWith("relay/swift");
      expect(trigger.textContent).toBe("Choose a model");
    });

    it("reflects host updates without silently picking a replacement", () => {
      const change = vi.fn<(value: string) => void>();

      const { rerender } = render(
        <ModelSelect
          items={models}
          value="direct/swift"
          onValueChange={change}
        />
      );

      const trigger = screen.getByRole("combobox", { name: "Model" });

      expect(trigger.textContent).toBe("Swift");

      rerender(
        <ModelSelect
          items={models.slice(1)}
          value="direct/swift"
          onValueChange={change}
        />
      );

      expect(trigger.textContent).toBe("Choose a model");
      expect(change).not.toHaveBeenCalled();
    });

    it("exposes only the supplied effort levels and hides empty catalogs", async () => {
      const change = vi.fn<(value: string) => void>();

      const { rerender } = render(
        <EffortSelect
          items={[{ value: "high", label: "High" }]}
          value={null}
          onValueChange={change}
        />
      );

      fireEvent.click(
        screen.getByRole("combobox", { name: "Reasoning effort" })
      );
      fireEvent.click(await screen.findByRole("option", { name: "High" }));

      rerender(
        <>
          <ModelSelect items={[]} value={null} onValueChange={change} />
          <EffortSelect items={[]} value="high" onValueChange={change} />
        </>
      );

      expect(screen.queryByRole("combobox")).toBeNull();
      expect(change).toHaveBeenCalledExactlyOnceWith("high");
    });
  });

  const computers = [
    { id: "local", label: "Laptop", online: true },
    { id: "server", label: "Studio", online: false },
    { id: "cloud", label: "Cloud chat", online: true },
  ];

  describe("composer computer", () => {
    it("skips offline computers and waits for the host to commit the change", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn<(id: string) => void>();
      const props = { computers, onValueChange };
      const { rerender } = render(<ComputerSelect {...props} value="local" />);
      const trigger = screen.getByRole("combobox", { name: "Computer" });
      trigger.focus();
      await user.keyboard("{Enter}");
      const offline = await screen.findByRole("option", { name: /Studio/u });

      expect([
        offline.getAttribute("aria-disabled"),
        offline.textContent,
      ]).toStrictEqual(["true", expect.stringContaining("Offline")]);

      const current = screen.getByRole("option", { name: "Laptop" });

      await waitFor(() => {
        expect(document.activeElement).toBe(current);
      });
      await user.keyboard("{End}{Enter}");

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith("cloud");
      expect(trigger.textContent).toContain("Laptop");

      rerender(<ComputerSelect {...props} value="cloud" />);

      expect(trigger.textContent).toContain("Cloud chat");
    });

    it("keeps unavailable bindings visible without silently retargeting", () => {
      const onValueChange = vi.fn<(id: string) => void>();

      const { rerender } = render(
        <ComputerSelect
          computers={computers}
          value="server"
          onValueChange={onValueChange}
        />
      );

      const trigger = screen.getByRole("combobox");

      expect(trigger.textContent).toContain("Offline");

      rerender(
        <ComputerSelect
          computers={[]}
          value="server"
          onValueChange={onValueChange}
        />
      );

      expect(trigger.textContent).toContain("Unavailable");
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it("shows a fixed destination without an interactive control", () => {
      render(<ComputerSelect computers={computers} value="local" />);

      expect(screen.queryByRole("combobox")).toBeNull();
      expect(screen.getByText("Laptop")).not.toBeNull();
    });
  });
});
