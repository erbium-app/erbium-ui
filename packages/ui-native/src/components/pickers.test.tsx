import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";

import { renderApp, wait } from "#test/render";

import {
  Autocomplete,
  AutocompleteInput,
  AutocompletePopup,
  AutocompleteTrigger,
  AutocompleteValue,
} from "./autocomplete";
import { ChipLabel } from "./chip";
import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxChipsTrigger,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "./combobox";
import {
  Command,
  CommandDialog,
  CommandDialogPanel,
  CommandInput,
  CommandItem,
  CommandList,
} from "./command";
import { Field, FieldLabel } from "./field";

const cities = ["Berlin", "Lisbon", "Mérida"];

const list = (
  <ComboboxContent aria-label="Cities">
    <ComboboxInput />
    <ComboboxEmpty>No city found.</ComboboxEmpty>
    <ComboboxList>
      {(city: string) => (
        <ComboboxItem key={city} value={city}>
          {city}
        </ComboboxItem>
      )}
    </ComboboxList>
  </ComboboxContent>
);

describe("Combobox", () => {
  it("picks from a full-height drawer that then closes", async () => {
    await renderApp(
      <Field>
        <FieldLabel>City</FieldLabel>
        <Combobox items={cities}>
          <ComboboxTrigger showClear>
            <ComboboxValue placeholder="Pick a city" />
          </ComboboxTrigger>
          {list}
        </Combobox>
      </Field>
    );

    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();

    await fireEvent.press(screen.getByRole("combobox", { name: "City" }));

    expect(screen.getByTestId("erbium-sheet").props.detents).toEqual([
      0,
      "100%",
    ]);

    await fireEvent.changeText(screen.getByLabelText("Search"), "lis");
    await fireEvent.press(screen.getByRole("option", { name: "Lisbon" }));
    await wait(50);

    expect(screen.queryByLabelText("Search")).toBeNull();
    expect(screen.getByText("Lisbon")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Clear" }));

    expect(screen.getByText("Pick a city")).toBeTruthy();
  });

  it("removes a chosen item with its chip", async () => {
    const onValueChange = jest.fn<(value: readonly string[]) => void>();
    await renderApp(
      <Combobox
        defaultValue={["Berlin"]}
        items={cities}
        multiple
        onValueChange={onValueChange}
      >
        <ComboboxChips>
          <ComboboxChip value="Berlin">
            <ChipLabel>Berlin</ChipLabel>
            <ComboboxChipRemove />
          </ComboboxChip>
          <ComboboxChipsTrigger aria-label="Cities">Add…</ComboboxChipsTrigger>
        </ComboboxChips>
        {list}
      </Combobox>
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Remove Berlin" })
    );

    expect(onValueChange.mock.calls[0]?.[0]).toEqual([]);
  });
});

describe("Autocomplete", () => {
  it("accepts text that no suggestion has", async () => {
    await renderApp(
      <Autocomplete items={cities}>
        <AutocompleteTrigger aria-label="City">
          <AutocompleteValue placeholder="City" />
        </AutocompleteTrigger>
        <AutocompletePopup aria-label="City">
          <AutocompleteInput aria-label="Text" />
        </AutocompletePopup>
      </Autocomplete>
    );
    await fireEvent.press(screen.getByRole("combobox", { name: "City" }));
    await fireEvent.changeText(screen.getByLabelText("Text"), "Porto");
    await fireEvent(screen.getByLabelText("Text"), "submitEditing", {});
    await wait(50);

    expect(screen.queryByLabelText("Text")).toBeNull();
    expect(screen.getByText("Porto")).toBeTruthy();
  });
});

describe("Command", () => {
  const command = (onSelect: () => void) => (
    <Command items={["Open", "Save"]}>
      <CommandInput />
      <CommandList>
        {(name: string) => (
          <CommandItem key={name} onSelect={onSelect} value={name}>
            {name}
          </CommandItem>
        )}
      </CommandList>
    </Command>
  );

  it("runs the first match with the return key and closes its palette", async () => {
    const onSelect = jest.fn<() => void>();
    await renderApp(
      <CommandDialog defaultOpen>
        <CommandDialogPanel>{command(onSelect)}</CommandDialogPanel>
      </CommandDialog>
    );
    await fireEvent.changeText(screen.getByLabelText("Search"), "sa");
    await fireEvent(screen.getByLabelText("Search"), "submitEditing", {});
    await wait(50);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText("Search")).toBeNull();
  });

  it("keeps the search when a command in a page runs", async () => {
    const onSelect = jest.fn<() => void>();
    await renderApp(command(onSelect));
    await fireEvent.changeText(screen.getByLabelText("Search"), "op");
    await fireEvent.press(screen.getByRole("button", { name: "Open" }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Search").props.value).toBe("op");
  });
});
