import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vite-plus/test";

import { StepIndicator, StepIndicatorItem } from "#blocks/step-indicator";
import type { StepIndicatorProps } from "#blocks/step-indicator";

const noop = () => {
  // The test moves the value itself.
};

const renderIndicator = (props: StepIndicatorProps) =>
  render(<StepIndicator onValueChange={noop} {...props} />);

/** Each step as drawn: hidden `_`, edge `.`, current `O`, any other `o`. */
const drawn = () =>
  [
    ...document.querySelectorAll<HTMLElement>(
      "[data-slot=step-indicator-control]"
    ),
  ]
    .map(({ dataset }) => {
      if (dataset.window === "hidden") {
        return "_";
      }

      if (dataset.window === "edge") {
        return ".";
      }

      return dataset.status === "current" ? "O" : "o";
    })
    .join("");

describe("StepIndicator maxVisible", () => {
  it.each([
    [0, "Oooo.____"],
    [2, "ooOo.____"],
    [3, "_.oOo.___"],
    [6, "____.oOoo"],
    [8, "____.oooO"],
    // Out of range still shows a full window.
    [-1, "oooo.____"],
    [20, "____.oooo"],
  ])("follows the current step at %i", (value, expected) => {
    renderIndicator({ count: 9, maxVisible: 5, value });

    expect(drawn()).toBe(expected);
  });

  it.each([
    [undefined, "oOo"],
    [3, "oOo"],
    [2, "oO_"],
    [0, "_O_"],
  ])("shows what fits in %s", (maxVisible, expected) => {
    renderIndicator({ maxVisible, count: 3, value: 1 });

    expect(drawn()).toBe(expected);
  });

  it("takes hidden steps out of reach and keeps the full count", () => {
    renderIndicator({ count: 9, maxVisible: 3, value: 4 });

    const items = screen.getAllByRole("listitem", { hidden: true });

    expect(items.map((item) => item.hasAttribute("inert"))).toStrictEqual([
      true,
      true,
      true,
      false,
      false,
      false,
      true,
      true,
      true,
    ]);
    expect(items[4]?.getAttribute("aria-posinset")).toBe("5");
    expect(items[4]?.getAttribute("aria-setsize")).toBe("9");
  });

  it("windows item children when given the count", () => {
    renderIndicator({
      children: ["a", "b", "c", "d"].map((label, index) => (
        <StepIndicatorItem key={label} index={index} label={label} />
      )),
      count: 4,
      maxVisible: 3,
      value: 0,
    });

    expect(drawn()).toBe("Oo._");
  });

  it("hands focus to the current step when the focused one leaves", () => {
    const { rerender } = renderIndicator({ count: 9, maxVisible: 3, value: 1 });

    screen.getByRole("button", { name: /^Step 1\b/u }).focus();
    rerender(
      <StepIndicator count={9} maxVisible={3} value={6} onValueChange={noop} />
    );

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Step 7" })
    );
  });

  it("leaves focus alone while the focused step shows", () => {
    const { rerender } = renderIndicator({ count: 9, maxVisible: 3, value: 1 });
    const focused = screen.getByRole("button", { name: "Step 3" });

    focused.focus();
    rerender(
      <StepIndicator count={9} maxVisible={3} value={2} onValueChange={noop} />
    );

    expect(document.activeElement).toBe(focused);
  });

  it("reports a controlled selection without changing the local step", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<(index: number) => void>();

    const { rerender } = renderIndicator({
      count: 3,
      defaultValue: 1,
      value: 0,
      onValueChange,
    });

    await user.click(screen.getByRole("button", { name: "Step 3" }));

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(2);
    expect(drawn()).toBe("Ooo");

    rerender(<StepIndicator count={3} onValueChange={onValueChange} />);

    expect(drawn()).toBe("oOo");
  });

  it("selects an edge step and moves the window to it", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<(index: number) => void>();

    render(
      <StepIndicator count={9} maxVisible={5} onValueChange={onValueChange} />
    );
    await user.click(screen.getByRole("button", { name: "Step 5" }));

    expect(onValueChange).toHaveBeenCalledWith(4);
    expect(drawn()).toBe("__.oOo.__");
  });
});
