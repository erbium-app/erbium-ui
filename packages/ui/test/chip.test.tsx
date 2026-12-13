import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import {
  Chip,
  ChipLabel,
  ChipMedia,
  ChipRemove,
  ChipTrigger,
} from "#components/chip";
import {
  Combobox,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipsInput,
  ComboboxValue,
} from "#components/combobox";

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

describe("chip integrations", () => {
  it("keeps page activation separate from closing a chip", () => {
    const activate = vi.fn<() => void>();
    const close = vi.fn<() => void>();
    render(
      <Chip>
        <ChipTrigger onClick={activate}>
          <ChipLabel>Roadmap</ChipLabel>
        </ChipTrigger>
        <ChipRemove aria-label="Close roadmap" onClick={close} />
      </Chip>
    );
    const remove = screen.getByRole("button", { name: "Close roadmap" });
    expect(remove.dataset.visibility).toBe("always");
    fireEvent.click(remove);
    expect(close).toHaveBeenCalledOnce();
    expect(activate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Roadmap" }));
    expect(activate).toHaveBeenCalledOnce();
  });

  it("removes a value through the combobox and leaves the field focused", () => {
    render(
      <Combobox multiple items={["Design"]} defaultValue={["Design"]}>
        <ComboboxChips>
          <ComboboxValue>
            {(items: string[]) =>
              items.map((item) => (
                <ComboboxChip removeVisibility="hover" key={item}>
                  {item}
                </ComboboxChip>
              ))
            }
          </ComboboxValue>
          <ComboboxChipsInput aria-label="Tags" />
        </ComboboxChips>
      </Combobox>
    );
    const remove = screen.getByRole("button", { name: "Remove" });
    expect(remove.dataset.visibility).toBe("hover");
    expect(remove.closest("[data-slot=combobox-chip]")).not.toBeNull();
    fireEvent.click(remove);
    expect(screen.queryByText("Design")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("combobox"));
  });
});
