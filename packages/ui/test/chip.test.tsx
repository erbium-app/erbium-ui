import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Chip, ChipLabel, ChipMedia, ChipRemove } from "#components/chip";
import {
  Combobox,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipsInput,
  ComboboxValue,
} from "#components/combobox";
import { Tabs, TabsChip, TabsList } from "#components/tabs";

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

  it("keeps a workspace close button outside the tab", () => {
    const close = vi.fn<() => void>();
    render(
      <Tabs defaultValue="one">
        <TabsList variant="chips">
          <TabsChip value="one">First</TabsChip>
          <TabsChip
            value="two"
            close={<ChipRemove aria-label="Close second" onClick={close} />}
          >
            Second
          </TabsChip>
        </TabsList>
      </Tabs>
    );
    const button = screen.getByRole("button", { name: "Close second" });
    expect(button.closest("[role=tab]")).toBeNull();
    fireEvent.click(button);
    expect(close).toHaveBeenCalledOnce();
    expect(screen.getByRole("tab", { selected: true }).textContent).toBe(
      "First"
    );
    fireEvent.click(screen.getByRole("tab", { name: "Second" }));
    expect(screen.getByRole("tab", { selected: true }).textContent).toBe(
      "Second"
    );
  });
});
