import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vite-plus/test";

import { ComposerComputer } from "#blocks/composer-computer";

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
    const { rerender } = render(<ComposerComputer {...props} value="local" />);
    const trigger = screen.getByRole("combobox", { name: "Computer" });
    await user.click(trigger);
    const offline = await screen.findByRole("option", { name: /Studio/u });

    expect(offline.getAttribute("aria-disabled")).toBe("true");
    expect(offline.textContent).toContain("Offline");

    await user.keyboard("{End}{Enter}");

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("cloud");
    expect(trigger.textContent).toContain("Laptop");

    rerender(<ComposerComputer {...props} value="cloud" />);

    expect(trigger.textContent).toContain("Cloud chat");
  });

  it("keeps unavailable bindings visible without silently retargeting", () => {
    const onValueChange = vi.fn<(id: string) => void>();

    const { rerender } = render(
      <ComposerComputer
        computers={computers}
        value="server"
        onValueChange={onValueChange}
      />
    );

    const trigger = screen.getByRole("combobox");

    expect(trigger.textContent).toContain("Offline");

    rerender(
      <ComposerComputer
        computers={[]}
        value="server"
        onValueChange={onValueChange}
      />
    );

    expect(trigger.textContent).toContain("Unavailable");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("shows a fixed destination without an interactive control", () => {
    render(<ComposerComputer computers={computers} value="local" />);

    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByText("Laptop")).not.toBeNull();
  });
});
