import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { useDragSelect } from "#hooks/use-drag-select";

const List = ({ selectRange }: { selectRange: () => void }) => {
  const handlers = useDragSelect({
    resolve: (target) => ({
      index: Number(target.textContent),
      selected: false,
    }),
    selectRange,
  });

  return (
    <ul {...handlers}>
      <li>1</li>
      <li>2</li>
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

describe(useDragSelect, () => {
  it("releases the document on cancel and unmount", () => {
    const { unmount } = render(<List selectRange={vi.fn<() => void>()} />);
    start();

    expect(canSelect()).toBeFalsy();

    fireEvent.pointerCancel(window);

    expect(canSelect()).toBeTruthy();

    start();
    unmount();

    expect(canSelect()).toBeTruthy();
  });

  it("suppresses only the click immediately after dragging", () => {
    const selectRange = vi.fn<() => void>();
    render(<List selectRange={selectRange} />);
    const end = screen.getByText("2");
    start();
    fireEvent.pointerOver(end, { buttons: 1 });
    fireEvent.pointerUp(end);

    expect(selectRange).toHaveBeenCalledOnce();
    expect(fireEvent.click(end)).toBeFalsy();
    expect(fireEvent.click(end)).toBeTruthy();
  });
});
