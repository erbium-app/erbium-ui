import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Chip, ChipLabel, ChipMedia, ChipRemove } from "#components/chip";

describe("chip", () => {
  it("keeps the full label and remove control separate from the media", () => {
    const remove = vi.fn<() => void>();
    render(
      <Chip radius="pill" dir="rtl">
        <ChipMedia>AB</ChipMedia>
        <ChipLabel>Long file name</ChipLabel>
        <ChipRemove
          visibility="hover"
          aria-label="Remove file"
          onClick={remove}
        />
      </Chip>
    );
    const close = screen.getByRole("button", { name: "Remove file" });
    expect(close.dataset.visibility).toBe("hover");
    expect(screen.getByText("Long file name").dataset.variant).toBe("fade");
    expect(close.parentElement?.dataset.radius).toBe("pill");
    fireEvent.click(close);
    expect(remove).toHaveBeenCalledOnce();
  });
});
