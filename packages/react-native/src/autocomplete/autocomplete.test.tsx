import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { renderInPortal } from "#test/overlay";

import {
  Autocomplete,
  useAutocompleteItems,
  useAutocompletePopup,
} from "./index";
import type { AutocompleteRootProps } from "./index";

const Surface = ({ onSelect }: { onSelect?: () => void }) => {
  const { open } = useAutocompletePopup();
  const items = useAutocompleteItems<string>();

  return open ? (
    <>
      <Autocomplete.Input testID="input" />
      {items.map((item) => (
        <Autocomplete.Item
          key={item}
          onSelect={onSelect}
          testID={item}
          value={item}
        >
          <Text>{item}</Text>
        </Autocomplete.Item>
      ))}
    </>
  ) : null;
};

const example = (
  props: AutocompleteRootProps<string> = {},
  onSelect?: () => void
) => (
  <Autocomplete.Root items={["react", "redux", "vite"]} {...props}>
    <Autocomplete.Trigger testID="trigger">
      <Autocomplete.Value placeholder="Tag" />
    </Autocomplete.Trigger>
    <Surface onSelect={onSelect} />
  </Autocomplete.Root>
);

describe("Autocomplete", () => {
  it("keeps the typed text as its value and closes with the return key", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await renderInPortal(example({ onValueChange }));
    await fireEvent.press(screen.getByTestId("trigger"));
    await fireEvent.changeText(screen.getByTestId("input"), "remix");

    expect(onValueChange).toHaveBeenLastCalledWith(
      "remix",
      expect.objectContaining({ reason: "input-change" })
    );
    expect(screen.queryByTestId("react")).toBeNull();

    await fireEvent(screen.getByTestId("input"), "submitEditing", {});

    expect(screen.queryByTestId("input")).toBeNull();
    expect(screen.getByText("remix")).toBeTruthy();
  });

  it("protects a read-only value in an open popup", async () => {
    const onSelect = jest.fn<() => void>();
    await renderInPortal(
      example({ defaultOpen: true, readOnly: true }, onSelect)
    );
    expect(screen.getByTestId("input")).toHaveProp("readOnly", true);
    await fireEvent.press(screen.getByTestId("redux"));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("fills in a pressed suggestion", async () => {
    await renderInPortal(example({ defaultOpen: true, defaultValue: "re" }));
    await fireEvent.press(screen.getByTestId("redux"));

    expect(screen.getByText("redux")).toBeTruthy();
    expect(screen.queryByTestId("input")).toBeNull();
  });

  it("runs the highlighted item's action with the return key", async () => {
    const onSelect = jest.fn<(...args: unknown[]) => void>();
    await renderInPortal(
      example(
        { autoHighlight: true, defaultOpen: true, defaultValue: "vi" },
        onSelect
      )
    );
    await fireEvent(screen.getByTestId("input"), "submitEditing", {});

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.getByText("vite")).toBeTruthy();
  });
});
