import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Checkbox, CheckboxGroup } from "#components/checkbox";
import { useDragSelect } from "#hooks/use-drag-select";
import type { DragSelectRange } from "#hooks/use-drag-select";

const List = ({
  handle,
  selectRange,
}: {
  handle?: string;
  selectRange: (range: DragSelectRange, initial: string) => void;
}) => {
  const handlers = useDragSelect({
    getSelection: () => "initial",
    resolve: (target) => ({
      index: Number(target.textContent),
      selected: false,
    }),
    handle,
    selectRange,
  });

  return (
    <ul {...handlers}>
      <li>1</li>
      <li>2</li>
      <li data-handle="">3</li>
    </ul>
  );
};

const start = () => {
  fireEvent.pointerDown(screen.getByText("1"), {
    button: 0,
    pointerType: "mouse",
  });
};

const canSelect = () =>
  document.dispatchEvent(new Event("selectstart", { cancelable: true }));

const dragOver = (text: string) => {
  fireEvent.pointerOver(screen.getByText(text), { buttons: 1 });
};

const checked = () =>
  screen
    .getAllByRole("checkbox")
    .map((checkbox) => checkbox.getAttribute("aria-checked"));

describe(useDragSelect, () => {
  it("releases the document on cancel and unmount", () => {
    const { unmount } = render(<List selectRange={vi.fn<() => void>()} />);
    start();

    expect(canSelect()).toBe(false);

    fireEvent.pointerCancel(window);

    expect(canSelect()).toBe(true);

    start();
    unmount();

    expect(canSelect()).toBe(true);
  });

  it("suppresses only the click immediately after dragging", () => {
    const selectRange = vi.fn<() => void>();
    render(<List selectRange={selectRange} />);
    const end = screen.getByText("2");
    start();
    fireEvent.pointerOver(end, { buttons: 1 });
    fireEvent.pointerUp(end);

    expect(selectRange).toHaveBeenCalledOnce();
    expect(fireEvent.click(end)).toBe(false);
    expect(fireEvent.click(end)).toBe(true);
  });

  it("spans from where it started, also when it turns back", () => {
    const selectRange = vi.fn<Parameters<typeof List>[0]["selectRange"]>();
    render(<List selectRange={selectRange} />);
    start();
    dragOver("3");
    dragOver("2");

    expect(selectRange.mock.calls.map(([range]) => range)).toStrictEqual([
      { end: 3, selected: true, start: 1 },
      { end: 2, selected: true, start: 1 },
    ]);
    expect(selectRange.mock.calls.map(([, initial]) => initial)).toStrictEqual([
      "initial",
      "initial",
    ]);
  });

  it("starts only on the handle", () => {
    const selectRange = vi.fn<() => void>();
    render(<List handle="[data-handle]" selectRange={selectRange} />);
    start();
    dragOver("2");

    expect(selectRange).not.toHaveBeenCalled();
  });
});

describe(CheckboxGroup, () => {
  it("restores the checkboxes a drag backs out of", () => {
    render(
      <CheckboxGroup defaultValue={["b"]}>
        {["a", "b", "c"].map((name) => (
          <Checkbox key={name} name={name} value={name} aria-label={name} />
        ))}
      </CheckboxGroup>
    );

    fireEvent.pointerDown(screen.getByLabelText("a"), {
      button: 0,
      pointerType: "mouse",
    });
    fireEvent.pointerOver(screen.getByLabelText("c"), { buttons: 1 });

    expect(checked()).toStrictEqual(["true", "true", "true"]);

    fireEvent.pointerOver(screen.getByLabelText("a"), { buttons: 1 });

    expect(checked()).toStrictEqual(["true", "true", "false"]);
  });
});
