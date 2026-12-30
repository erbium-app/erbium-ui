import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { InputGroupStatus } from "#components/input-group";

describe(InputGroupStatus, () => {
  it("shows one state at a time and announces what it means", () => {
    const { container, rerender } = render(<InputGroupStatus status="idle" />);

    const root = container.querySelector<HTMLElement>(
      '[data-slot="input-group-status"]'
    );

    const shown = () =>
      root?.querySelector<HTMLElement>('[data-active="true"]')?.dataset.state;

    expect(shown()).toBe("idle");
    expect(screen.getByRole("status").textContent).toBe("");

    rerender(
      <InputGroupStatus status="success">sam is available</InputGroupStatus>
    );

    expect(shown()).toBe("success");
    expect(root?.dataset.status).toBe("success");
    expect(screen.getByRole("status").textContent).toBe("sam is available");
  });
});
