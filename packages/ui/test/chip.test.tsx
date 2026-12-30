import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
  ComboboxChipRemove,
  ComboboxChipsInput,
  ComboboxValue,
} from "#components/combobox";
import { InlineReference } from "#components/inline-reference";

describe("chip", () => {
  it("keeps the full label and remove control separate from the media", () => {
    const remove = vi.fn<() => void>();
    render(
      <Chip dir="rtl">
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

    fireEvent.click(close);

    expect(remove).toHaveBeenCalledOnce();
  });

  it("is not selectable, except as a reference in running text", () => {
    const { container } = render(
      <>
        <Chip>Design</Chip>
        <InlineReference>notes.md</InlineReference>
      </>
    );

    const [chip, reference] = container.children;

    expect(chip?.classList.contains("select-none")).toBe(true);
    expect(reference?.classList.contains("select-none")).toBe(false);
    expect(reference?.classList.contains("select-auto")).toBe(true);
  });

  it("marks a chip that keeps its hover remove button shown", () => {
    const { container } = render(
      <Chip revealed>
        <ChipLabel>Roadmap</ChipLabel>
        <ChipRemove visibility="hover" aria-label="Close roadmap" />
      </Chip>
    );

    expect(
      container.querySelector("[data-slot=chip][data-revealed]")
    ).not.toBeNull();
  });
});

describe("chip remove wording", () => {
  it("names the button and its tooltip after the surface's word", async () => {
    render(
      <Chip>
        <ChipLabel>Roadmap</ChipLabel>
        <ChipRemove label="Close" />
      </Chip>
    );

    const close = screen.getByRole("button", {
      description: "Roadmap",
      name: "Close",
    });

    expect(close.dataset.slot).toBe("chip-remove");

    await userEvent.hover(close);

    await expect(screen.findByText("Close")).resolves.toBeDefined();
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
                <ComboboxChip key={item}>
                  <ChipLabel>{item}</ChipLabel>
                  <ComboboxChipRemove visibility="hover" />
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
