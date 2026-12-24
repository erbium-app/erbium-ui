import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import {
  Select,
  SelectContent,
  SelectEmpty,
  SelectItem,
  SelectList,
  SelectSearch,
  SelectTrigger,
  SelectValue,
} from "#components/select";

const countries = [
  { label: "Argentina", value: "ar" },
  { label: "Brazil", value: "br" },
  { label: "Japan", value: "jp" },
];

const SearchableSelect = () => (
  <Select searchable items={countries}>
    <SelectTrigger aria-label="Country">
      <SelectValue placeholder="Select country" />
    </SelectTrigger>
    <SelectContent>
      <SelectSearch aria-label="Filter countries" />
      <SelectEmpty>No countries found.</SelectEmpty>
      <SelectList>
        {countries.map((country) => (
          <SelectItem key={country.value} value={country.value}>
            {country.label}
          </SelectItem>
        ))}
      </SelectList>
    </SelectContent>
  </Select>
);

describe("searchable select", () => {
  it("narrows the items as the query changes and reports an empty result", async () => {
    render(<SearchableSelect />);
    fireEvent.click(screen.getByRole("combobox", { name: "Country" }));

    const input = await screen.findByRole("searchbox", {
      name: "Filter countries",
    });

    expect(screen.getAllByRole("option")).toHaveLength(3);

    fireEvent.change(input, { target: { value: "jap" } });
    await waitFor(() => {
      expect(screen.getAllByRole("option")).toHaveLength(1);
    });

    expect(screen.getByRole("option", { name: "Japan" })).toBeTruthy();

    fireEvent.change(input, { target: { value: "zzz" } });

    await expect(
      screen.findByText("No countries found.")
    ).resolves.toBeTruthy();
  });

  it("keeps the selection and its label after the query filters the item out", async () => {
    render(<SearchableSelect />);
    const trigger = screen.getByRole("combobox", { name: "Country" });
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole("option", { name: "Brazil" }));
    await waitFor(() => {
      expect(trigger.textContent).toBe("Brazil");
    });

    fireEvent.click(trigger);

    const input = await screen.findByRole("searchbox", {
      name: "Filter countries",
    });

    fireEvent.change(input, { target: { value: "jap" } });
    await waitFor(() => {
      expect(screen.queryByRole("option", { name: "Brazil" })).toBeNull();
    });

    expect(trigger.textContent).toBe("Brazil");
  });

  it("highlights the hovered item while focus stays in the search field", async () => {
    render(<SearchableSelect />);
    fireEvent.click(screen.getByRole("combobox", { name: "Country" }));

    const input = await screen.findByRole("searchbox", {
      name: "Filter countries",
    });

    const option = screen.getByRole("option", { name: "Japan" });

    fireEvent.pointerMove(option);
    fireEvent.mouseMove(option);

    await waitFor(() => {
      expect(Object.hasOwn(option.dataset, "highlighted")).toBeTruthy();
    });

    expect(document.activeElement).toBe(input);
    // The row paints from the highlight, not from focus, which never leaves the input.
    expect(option.className).toContain("data-highlighted:bg-accent");
    expect(option.className).not.toContain("focus:bg-accent");
  });

  it("renders a plain select with no search parts", async () => {
    render(
      <Select items={countries}>
        <SelectTrigger aria-label="Country">
          <SelectValue placeholder="Select country" />
        </SelectTrigger>
        <SelectContent>
          {countries.map((country) => (
            <SelectItem key={country.value} value={country.value}>
              {country.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
    fireEvent.click(screen.getByRole("combobox", { name: "Country" }));

    await expect(screen.findAllByRole("option")).resolves.toHaveLength(3);
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("keeps the compact icon size on a small trigger's chevron", () => {
    render(
      <Select items={countries}>
        <SelectTrigger aria-label="Country" size="sm">
          <SelectValue placeholder="Select country" />
        </SelectTrigger>
      </Select>
    );

    const trigger = screen.getByRole("combobox", { name: "Country" });
    const chevron = trigger.querySelector("[data-slot=rotating-chevron]");

    expect(trigger.dataset.size).toBe("sm");
    expect(trigger.className).toContain("control-size-sm");
    expect(trigger.className).toContain("rounded-button-xs");
    expect(trigger.className).toContain(
      "[&_svg:not([class*='size-'])]:size-control-icon-sm"
    );
    expect(chevron?.getAttribute("class")).not.toContain("size-control-icon");
  });
});
