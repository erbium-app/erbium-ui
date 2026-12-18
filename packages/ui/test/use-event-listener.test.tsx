import { fireEvent, render } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import { useEventListener } from "#hooks/use-event-listener";

const Listener = ({ onPress }: { onPress: (key: string) => void }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEventListener(
    () => ref.current?.ownerDocument,
    "keydown",
    (event) => {
      onPress(event.key);
    }
  );

  return <div ref={ref} />;
};

describe("event listeners", () => {
  it("runs the latest listener, and stops on unmount", () => {
    const first = vi.fn<(key: string) => void>();
    const second = vi.fn<(key: string) => void>();
    const { rerender, unmount } = render(<Listener onPress={first} />);

    fireEvent.keyDown(document, { key: "a" });
    rerender(<Listener onPress={second} />);
    fireEvent.keyDown(document, { key: "b" });
    unmount();
    fireEvent.keyDown(document, { key: "c" });

    expect({
      first: first.mock.calls,
      second: second.mock.calls,
    }).toStrictEqual({ first: [["a"]], second: [["b"]] });
  });
});
