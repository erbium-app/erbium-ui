import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import { PasswordInput } from "../src/components/password-input";
import { useEventListener } from "../src/hooks/use-event-listener";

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

  it.each(["submit", "reset"] as const)(
    "hides a shown password on form %s",
    (type) => {
      render(
        <form aria-label="Sign in">
          <PasswordInput aria-label="Password" />
        </form>
      );

      const input = screen.getByLabelText("Password");
      fireEvent.click(screen.getByRole("button", { name: "Show password" }));
      const shown = input.getAttribute("type");
      fireEvent[type](screen.getByRole("form"));

      expect([shown, input.getAttribute("type")]).toStrictEqual([
        "text",
        "password",
      ]);
    }
  );
});
