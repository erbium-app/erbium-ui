import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { renderInPortal } from "#test/overlay";

import { filterItems, flattenItems, labelOf } from "./core";
import { Combobox, useComboboxPopup } from "./index";
import type { ComboboxRootProps } from "./index";

interface City {
  label: string;
  value: string;
}

const berlin = { label: "Berlin", value: "ber" };
const lisbon = { label: "Lisbon", value: "lis" };
const merida = { label: "Mérida", value: "mid" };
const cities = [berlin, lisbon, merida];

/** Stands in for the surface the list opens in. */
const Surface = () => {
  const { open } = useComboboxPopup();

  return open ? (
    <>
      <Combobox.Input testID="search" />
      <Combobox.Empty>No city</Combobox.Empty>
      <Combobox.List>
        {(item: City) => (
          <Combobox.Item key={item.value} testID={item.value} value={item}>
            <Text>{item.label}</Text>
            <Combobox.ItemIndicator testID={`${item.value}-mark`} />
          </Combobox.Item>
        )}
      </Combobox.List>
    </>
  ) : null;
};

const example = <TMultiple extends boolean = false>(
  props: ComboboxRootProps<City, TMultiple> = {}
) => (
  <Combobox.Root items={cities} {...props}>
    <Combobox.Trigger testID="trigger">
      <Combobox.Value<City> placeholder="Pick a city" />
    </Combobox.Trigger>
    <Combobox.Clear testID="clear" />
    <Surface />
  </Combobox.Root>
);

describe(filterItems, () => {
  const options = {
    filter: (item: string, query: string) => item.includes(query),
    itemToString: labelOf,
    limit: 2,
    query: "a",
  };

  it("keeps matches in their groups, up to the limit", () => {
    const groups = [
      { items: ["x"], label: "None" },
      { items: ["a", "ab"], label: "One" },
      { items: ["ac"], label: "Two" },
    ];

    expect(filterItems(groups, options)).toEqual([
      { items: ["a", "ab"], label: "One" },
    ]);
    expect(flattenItems(groups)).toEqual(["x", "a", "ab", "ac"]);
  });

  it("shows everything for a blank search or a search that runs elsewhere", () => {
    expect(filterItems(["x", "y"], { ...options, query: " " })).toHaveLength(2);
    expect(filterItems(["x"], { ...options, filter: null })).toEqual(["x"]);
  });
});

describe("Combobox", () => {
  it("picks one item, shows it and closes", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await renderInPortal(example({ onValueChange }));

    expect(screen.getByText("Pick a city")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("trigger"));
    await fireEvent.press(screen.getByTestId("lis"));

    expect(onValueChange).toHaveBeenCalledWith(
      lisbon,
      expect.objectContaining({ reason: "item-press" })
    );
    expect(screen.queryByTestId("search")).toBeNull();
    expect(screen.getByTestId("trigger").props.accessibilityValue).toEqual({
      text: "Lisbon",
    });
  });

  it("finds an item without its accent, and says when there is none", async () => {
    await renderInPortal(example({ defaultOpen: true }));
    await fireEvent.changeText(screen.getByTestId("search"), "merida");

    expect(screen.getByTestId("mid")).toBeTruthy();
    expect(screen.queryByTestId("ber")).toBeNull();

    await fireEvent.changeText(screen.getByTestId("search"), "zz");

    expect(screen.getByText("No city")).toBeTruthy();
  });

  it("picks the first match with the return key when it is highlighted", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await renderInPortal(
      example({ autoHighlight: true, defaultOpen: true, onValueChange })
    );
    await fireEvent(screen.getByTestId("search"), "submitEditing", {});

    expect(onValueChange).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId("search"), "l");
    await fireEvent(screen.getByTestId("search"), "submitEditing", {});

    expect(onValueChange).toHaveBeenCalledWith(berlin, expect.anything());
  });

  it("preserves the query when a multiple selection is canceled", async () => {
    await renderInPortal(
      example<true>({
        defaultOpen: true,
        multiple: true,
        onValueChange: (_value, details) => {
          details.cancel();
        },
      })
    );
    await fireEvent.changeText(screen.getByTestId("search"), "lis");
    await fireEvent.press(screen.getByTestId("lis"));
    expect(screen.getByTestId("search")).toHaveDisplayValue("lis");
  });

  it("adds and removes items while it stays open with `multiple`", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await renderInPortal(
      example<true>({
        defaultOpen: true,
        defaultValue: [berlin],
        multiple: true,
        onValueChange,
      })
    );

    expect(screen.getByTestId("ber-mark")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("lis"));
    expect(onValueChange).toHaveBeenLastCalledWith(
      [berlin, lisbon],
      expect.anything()
    );

    await fireEvent.press(screen.getByTestId("ber"));
    expect(onValueChange).toHaveBeenLastCalledWith([lisbon], expect.anything());
    expect(screen.getByTestId("search")).toBeTruthy();
  });

  it("keeps the value when the change is canceled, and clears it on request", async () => {
    await renderInPortal(
      example({
        defaultOpen: true,
        defaultValue: berlin,
        onValueChange: (value, details) => {
          if (value !== null) {
            details.cancel();
          }
        },
      })
    );
    await fireEvent.press(screen.getByTestId("lis"));

    expect(screen.getByTestId("search")).toBeTruthy();
    expect(screen.getByTestId("trigger").props.accessibilityValue).toEqual({
      text: "Berlin",
    });

    await fireEvent.press(screen.getByTestId("clear"));

    expect(screen.getByText("Pick a city")).toBeTruthy();
    expect(screen.queryByTestId("clear")).toBeNull();
  });
});
