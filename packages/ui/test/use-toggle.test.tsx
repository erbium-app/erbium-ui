import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { useToggle } from "#hooks/use-toggle";

const Playback = () => {
  const [playing, togglePlaying] = useToggle(true);

  return (
    <button type="button" onClick={togglePlaying}>
      {playing ? "Pause" : "Play"}
    </button>
  );
};

describe(useToggle, () => {
  it("flips an initially true value when passed directly to onClick", () => {
    render(<Playback />);
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));

    expect(screen.getByRole("button", { name: "Play" })).toBeDefined();
  });

  it("applies every queued toggle to the latest value", () => {
    const { result } = renderHook(() => useToggle());
    const [, toggle] = result.current;
    act(() => {
      toggle();
      toggle();
    });

    expect(result.current[0]).toBeFalsy();
  });
});
