import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { renderInPortal } from "#test/overlay";

import { Cascader, useCascaderPopup } from "./index";
import type { CascaderNode, CascaderRootProps } from "./index";

const items: CascaderNode[] = [
  {
    children: [
      {
        children: [
          { label: "Kyoto", value: "kyoto" },
          { label: "Tokyo", value: "tokyo" },
        ],
        label: "Japan",
        value: "japan",
      },
    ],
    label: "Asia",
    value: "asia",
  },
  { label: "Elsewhere", value: "else" },
];

const Surface = () => {
  const { open, setOpen } = useCascaderPopup();

  return open ? (
    <>
      <Text
        onPress={() => {
          setOpen(false, "back-button");
        }}
        testID="phone-back"
      />
      <Cascader.Back testID="back" />
      <Cascader.Search testID="search" />
      <Cascader.LevelLabel testID="level" />
      <Cascader.Empty>Nothing</Cascader.Empty>
      <Cascader.List>
        {(row) => (
          <Cascader.Item key={row.node.value} row={row} testID={row.node.value}>
            <Text>{row.node.label}</Text>
            <Cascader.ItemTrail testID={`${row.node.value}-trail`} />
            <Cascader.ItemCount testID={`${row.node.value}-count`} />
          </Cascader.Item>
        )}
      </Cascader.List>
    </>
  ) : null;
};

const example = <TMultiple extends boolean = false>(
  props: Partial<CascaderRootProps<CascaderNode, TMultiple>> = {}
) => (
  <Cascader.Root items={items} {...props}>
    <Cascader.Trigger testID="trigger">
      <Cascader.Value placeholder="Pick a place" testID="value" />
    </Cascader.Trigger>
    <Cascader.Clear testID="clear" />
    <Surface />
  </Cascader.Root>
);

describe("Cascader", () => {
  it("disables rows when opened programmatically while disabled", async () => {
    await renderInPortal(example({ defaultOpen: true, disabled: true }));
    expect(screen.getByTestId("asia")).toBeDisabled();
  });

  it("walks down to a leaf, picks it and opens there again", async () => {
    const onValueChange = jest.fn<(value: string | null) => void>();
    await renderInPortal(example({ onValueChange }));
    await fireEvent.press(screen.getByTestId("trigger"));
    await fireEvent.press(screen.getByTestId("asia"));

    expect(screen.getByTestId("level")).toHaveTextContent("Asia");

    await fireEvent.press(screen.getByTestId("japan"));
    await fireEvent.press(screen.getByTestId("tokyo"));

    expect(onValueChange.mock.calls[0]?.[0]).toBe("tokyo");
    expect(screen.queryByTestId("search")).toBeNull();
    expect(screen.getByTestId("value")).toHaveTextContent(
      "Asia / Japan / Tokyo"
    );

    await fireEvent.press(screen.getByTestId("trigger"));

    expect(screen.getByTestId("level")).toHaveTextContent("Japan");

    await fireEvent.press(screen.getByTestId("clear"));

    expect(screen.getByTestId("value")).toHaveTextContent("Pick a place");
  });

  it("finds an option at any depth and shows the way to it", async () => {
    await renderInPortal(example({ defaultOpen: true }));
    await fireEvent.changeText(screen.getByTestId("search"), "TOK");

    expect(screen.getByTestId("tokyo-trail")).toHaveTextContent("Asia / Japan");
    expect(screen.queryByTestId("else")).toBeNull();

    await fireEvent.changeText(screen.getByTestId("search"), "zz");

    expect(screen.getByText("Nothing")).toBeTruthy();
  });

  it("counts what is chosen below a branch with `multiple`", async () => {
    const onValueChange = jest.fn<(value: readonly string[]) => void>();
    await renderInPortal(
      example<true>({
        defaultOpen: true,
        defaultValue: ["tokyo", "kyoto"],
        multiple: true,
        onValueChange,
      })
    );

    expect(screen.getByTestId("asia-count")).toHaveTextContent("2");

    await fireEvent.press(screen.getByTestId("asia"));
    await fireEvent.press(screen.getByTestId("japan"));
    await fireEvent.press(screen.getByTestId("kyoto"));

    expect(onValueChange.mock.calls[0]?.[0]).toEqual(["tokyo"]);
    expect(screen.getByTestId("search")).toBeTruthy();
  });

  it("goes up a level with its back button and with the phone's", async () => {
    await renderInPortal(
      example({
        defaultLevel: ["asia", "japan"],
        defaultOpen: true,
        revealSelected: false,
      })
    );
    await fireEvent.press(screen.getByTestId("back"));

    expect(screen.getByTestId("japan")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("phone-back"));

    expect(screen.queryByTestId("back")).toBeNull();
    expect(screen.getByTestId("else")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("phone-back"));

    expect(screen.queryByTestId("else")).toBeNull();
  });
});
