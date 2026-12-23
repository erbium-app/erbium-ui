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

  it("marks the selected option with the pressed surface instead of a check icon", async () => {
    render(<SearchableSelect />);
    const trigger = screen.getByRole("combobox", { name: "Country" });
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole("option", { name: "Brazil" }));
    await waitFor(() => {
      expect(trigger.textContent).toBe("Brazil");
    });

    fireEvent.click(trigger);

    const selected = await screen.findByRole("option", { name: "Brazil" });

    expect(Object.hasOwn(selected.dataset, "selected")).toBeTruthy();
    expect(selected.className).toContain("data-[selected]:bg-accent-pressed");
    expect(selected.className).toContain(
      "data-highlighted:data-[selected]:bg-accent-pressed"
    );
    expect(selected.querySelector("svg")).toBeNull();
    expect(screen.getByRole("listbox").className).toContain("scroll-py-10");
  });

  it("truncates the default select value with the shared truncation styles", async () => {
    render(<SearchableSelect />);
    const trigger = screen.getByRole("combobox", { name: "Country" });
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole("option", { name: "Brazil" }));
    await waitFor(() => {
      expect(trigger.textContent).toBe("Brazil");
    });

    const value = trigger.querySelector<HTMLElement>(
      '[data-slot="select-value"]'
    );

    expect(value?.className).toContain("text-ellipsis");
    expect(value?.className).toContain("overflow-hidden");
  });

  it("spaces rows with the same joined gap as sidebar items", async () => {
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
    await screen.findAllByRole("option");

    expect(screen.getByRole("listbox").firstElementChild?.className).toContain(
      "gap-joined"
    );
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
});
