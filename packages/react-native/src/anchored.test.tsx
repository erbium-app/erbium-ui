import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { ContextMenu } from "#context-menu/index";
import { DirectionProvider } from "#direction/index";
import { Field } from "#field/index";
import { Menu } from "#menu/index";
import { Popover } from "#popover/index";
import { Select } from "#select/index";
import type { SelectRootProps } from "#select/index";
import { placeViews } from "#test/layout";
import { flushFrame, mockBackButton, renderInPortal } from "#test/overlay";
import { Tooltip } from "#tooltip/index";

const layout = async (testID: string, width: number, height: number) => {
  await fireEvent(
    screen.getByTestId(testID, { includeHiddenElements: true }),
    "layout",
    {
      nativeEvent: { layout: { height, width, x: 0, y: 0 } },
    }
  );
};

describe("Popover", () => {
  const example = (
    <Popover.Root defaultOpen>
      <Popover.Trigger testID="trigger" />
      <Popover.Portal>
        <Popover.Positioner align="start" sideOffset={4} testID="positioner">
          <Popover.Popup testID="popup" />
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );

  it("shows itself below its trigger once measured", async () => {
    placeViews({ trigger: { height: 40, width: 100, x: 50, y: 100 } });
    await renderInPortal(example);

    expect(screen.getByTestId("positioner")).toHaveStyle({ opacity: 0 });

    await layout("positioner", 160, 200);

    expect(screen.getByTestId("positioner")).toHaveStyle({
      opacity: 1,
      transform: [{ translateX: 50 }, { translateY: 144 }],
    });
    expect(screen.getByTestId("positioner")).toHaveProp("data-side", "bottom");
  });

  it("flips above a trigger at the bottom of the screen", async () => {
    placeViews({ trigger: { height: 40, width: 100, x: 50, y: 700 } });
    await renderInPortal(example);
    await layout("positioner", 160, 200);

    expect(screen.getByTestId("positioner")).toHaveProp("data-side", "top");
    expect(screen.getByTestId("positioner")).toHaveStyle({
      transform: [{ translateX: 50 }, { translateY: 496 }],
    });
  });

  it("measures from the start edge in right-to-left text", async () => {
    placeViews({ trigger: { height: 40, width: 100, x: 250, y: 100 } });
    await renderInPortal(
      <DirectionProvider direction="rtl">{example}</DirectionProvider>
    );
    await layout("positioner", 160, 200);

    // Right edges line up at 350, which is 50 left of the start edge.
    expect(screen.getByTestId("positioner")).toHaveStyle({
      start: 0,
      transform: [{ translateX: -50 }, { translateY: 144 }],
    });
  });
});

describe("Menu", () => {
  it("runs an item and closes", async () => {
    const onPress = jest.fn<(...args: unknown[]) => void>();

    await renderInPortal(
      <Menu.Root>
        <Menu.Trigger aria-label="More" />
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup testID="popup">
              <Menu.Item aria-label="Copy" onPress={onPress} />
              <Menu.Item aria-label="Delete" disabled onPress={onPress} />
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    );
    await fireEvent.press(screen.getByRole("button", { name: "More" }));

    expect(screen.getByTestId("popup")).toHaveProp("role", "menu");

    await fireEvent.press(screen.getByLabelText("Delete"));

    expect(onPress).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByLabelText("Copy"));
    await flushFrame();

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText("Copy")).toBeNull();
  });

  it("stays open for checks, and keeps one radio item", async () => {
    const onCheckedChange = jest.fn<(...args: unknown[]) => void>();
    const onValueChange = jest.fn<(...args: unknown[]) => void>();

    await renderInPortal(
      <Menu.Root defaultOpen>
        <Menu.Portal>
          <Menu.Popup>
            <Menu.CheckboxItem
              aria-label="Wrap"
              onCheckedChange={onCheckedChange}
            >
              <Menu.CheckboxItemIndicator testID="mark" />
            </Menu.CheckboxItem>
            <Menu.RadioGroup defaultValue="a" onValueChange={onValueChange}>
              <Menu.RadioItem aria-label="A" value="a" />
              <Menu.RadioItem aria-label="B" value="b" />
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Portal>
      </Menu.Root>
    );
    await fireEvent.press(screen.getByLabelText("Wrap"));
    await flushFrame();

    expect(screen.getByLabelText("Wrap")).toBeChecked();
    expect(screen.getByTestId("mark")).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText("B"));

    expect(screen.getByLabelText("A")).not.toBeChecked();
    expect(screen.getByLabelText("B")).toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith("b", expect.anything());
  });

  it("closes a submenu alone on back, and the whole chain on an item", async () => {
    const back = mockBackButton();

    await renderInPortal(
      <Menu.Root defaultOpen>
        <Menu.Portal>
          <Menu.Popup testID="menu">
            <Menu.SubmenuRoot>
              <Menu.SubmenuTrigger aria-label="Share" />
              <Menu.Portal>
                <Menu.Popup testID="submenu">
                  <Menu.Item aria-label="Mail" />
                </Menu.Popup>
              </Menu.Portal>
            </Menu.SubmenuRoot>
          </Menu.Popup>
        </Menu.Portal>
      </Menu.Root>
    );
    await fireEvent.press(screen.getByLabelText("Share"));

    expect(screen.getByTestId("submenu")).toBeOnTheScreen();

    await back.press();
    await flushFrame();

    expect(screen.queryByTestId("submenu")).toBeNull();
    expect(screen.getByTestId("menu")).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText("Share"));
    await fireEvent.press(screen.getByLabelText("Mail"));
    await flushFrame();

    expect(screen.queryByTestId("menu")).toBeNull();
  });
});

describe("ContextMenu", () => {
  const example = (onPress?: () => void) => (
    <ContextMenu.Root>
      <ContextMenu.Trigger onPress={onPress} testID="area" />
      <ContextMenu.Portal>
        <ContextMenu.Positioner testID="positioner">
          <ContextMenu.Popup testID="popup" />
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );

  it("opens where the finger is, on a long press only", async () => {
    const onPress = jest.fn<(...args: unknown[]) => void>();
    await renderInPortal(example(onPress));
    await fireEvent.press(screen.getByTestId("area"));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("popup")).toBeNull();

    await fireEvent(screen.getByTestId("area"), "longPress", {
      nativeEvent: { pageX: 120, pageY: 240 },
    });
    await layout("positioner", 160, 100);

    expect(screen.getByTestId("positioner")).toHaveStyle({
      transform: [{ translateX: 120 }, { translateY: 240 }],
    });
  });

  it("takes the menu's own items", async () => {
    const onPress = jest.fn<(...args: unknown[]) => void>();
    await renderInPortal(
      <ContextMenu.Root defaultOpen>
        <ContextMenu.Portal>
          <ContextMenu.Positioner>
            <ContextMenu.Popup>
              <Menu.Item onPress={onPress} testID="copy" />
            </ContextMenu.Popup>
          </ContextMenu.Positioner>
        </ContextMenu.Portal>
      </ContextMenu.Root>
    );
    await fireEvent.press(screen.getByTestId("copy"));
    await flushFrame();

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("copy")).toBeNull();
  });

  it("opens beside the area from a screen reader's action", async () => {
    placeViews({ area: { height: 60, width: 200, x: 20, y: 100 } });
    await renderInPortal(example());
    await fireEvent(screen.getByTestId("area"), "accessibilityAction", {
      nativeEvent: { actionName: "open-menu" },
    });
    await layout("positioner", 160, 100);

    expect(screen.getByTestId("positioner")).toHaveStyle({
      transform: [{ translateX: 20 }, { translateY: 160 }],
    });
  });
});

describe("Select", () => {
  const Example = <T extends boolean = false>(props: SelectRootProps<T>) => (
    <Select.Root {...props}>
      <Select.Trigger>
        <Select.Value placeholder="Pick a fruit" testID="value" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup testID="popup">
            {["Apple", "Pear"].map((fruit) => (
              <Select.Item
                aria-label={fruit}
                key={fruit}
                value={fruit.toLowerCase()}
              >
                <Select.ItemText>{fruit}</Select.ItemText>
                <Select.ItemIndicator testID={`${fruit}-mark`} />
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );

  it("allows browsing a read-only list without changing the selection", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await renderInPortal(<Example onValueChange={onValueChange} readOnly />);
    await fireEvent.press(screen.getByRole("combobox"));
    expect(screen.getByLabelText("Pear")).toBeDisabled();
    await fireEvent.press(screen.getByLabelText("Pear"));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("chooses an option, closes, and shows its label", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await renderInPortal(<Example onValueChange={onValueChange} />);

    expect(screen.getByTestId("value")).toHaveTextContent("Pick a fruit");

    await fireEvent.press(screen.getByRole("combobox"));
    await fireEvent.press(screen.getByLabelText("Pear"));
    await flushFrame();

    expect(onValueChange).toHaveBeenCalledWith("pear", expect.anything());
    expect(screen.queryByTestId("popup")).toBeNull();
    expect(screen.getByTestId("value")).toHaveTextContent("Pear");
    expect(screen.getByRole("combobox")).toHaveAccessibilityValue({
      text: "Pear",
    });
  });

  it("knows a label before it opens, from items", async () => {
    await renderInPortal(
      <Example defaultValue="pear" items={{ pear: "Pear" }} />
    );

    expect(screen.getByTestId("value")).toHaveTextContent("Pear");
  });

  it("stays open with multiple and collects values", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await renderInPortal(
      <Example<true> defaultOpen multiple onValueChange={onValueChange} />
    );
    await fireEvent.press(screen.getByLabelText("Apple"));
    await fireEvent.press(screen.getByLabelText("Pear"));

    expect(onValueChange.mock.lastCall?.[0]).toEqual(["apple", "pear"]);
    expect(screen.getByLabelText("Apple")).toBeSelected();
    expect(screen.getByTestId("Apple-mark")).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText("Apple"));

    expect(onValueChange.mock.lastCall?.[0]).toEqual(["pear"]);
    expect(screen.getByTestId("popup")).toBeOnTheScreen();
  });

  it("keeps a controlled value, and stays closed while disabled", async () => {
    const view = await renderInPortal(<Example defaultOpen value="apple" />);
    await fireEvent.press(screen.getByLabelText("Pear"));
    await flushFrame();

    expect(screen.getByTestId("value")).toHaveTextContent("Apple");

    await view.rerenderInPortal(<Example disabled key="disabled" />);
    await flushFrame();
    await fireEvent.press(screen.getByRole("combobox"));

    expect(screen.queryByTestId("popup")).toBeNull();
  });

  it("takes its name and state from a field", async () => {
    await renderInPortal(
      <Field.Root disabled>
        <Field.Label>Fruit</Field.Label>
        <Example />
      </Field.Root>
    );

    expect(screen.getByRole("combobox", { name: "Fruit" })).toBeDisabled();
  });
});

describe("Tooltip", () => {
  it("does not dismiss a controlled tooltip from a disabled trigger", async () => {
    const onOpenChange = jest.fn<(...args: unknown[]) => void>();
    await renderInPortal(
      <Tooltip.Root onOpenChange={onOpenChange} open>
        <Tooltip.Trigger aria-label="Copy" disabled />
      </Tooltip.Root>
    );
    await fireEvent(screen.getByLabelText("Copy"), "pressOut");
    await act(async () => {
      await jest.advanceTimersByTimeAsync(2000);
    });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("shows on a long press and goes a moment after the finger lifts", async () => {
    await renderInPortal(
      <Tooltip.Root closeDelay={1000}>
        <Tooltip.Trigger aria-label="Copy" />
        <Tooltip.Portal>
          <Tooltip.Positioner>
            <Tooltip.Popup testID="popup">
              <Text>Copy</Text>
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    );

    const popup = () =>
      screen.queryByTestId("popup", { includeHiddenElements: true });

    const trigger = screen.getByRole("button", { name: "Copy" });
    await fireEvent(trigger, "longPress", { nativeEvent: {} });

    expect(popup()).toBeOnTheScreen();
    // The app stays reachable: a tooltip is not a modal layer.
    expect(screen.getByRole("button", { name: "Copy" })).toBeOnTheScreen();

    await fireEvent(trigger, "pressOut");
    await act(async () => {
      jest.advanceTimersByTime(900);
      await Promise.resolve();
    });

    expect(popup()).toBeOnTheScreen();

    await act(async () => {
      jest.advanceTimersByTime(200);
      await Promise.resolve();
    });
    await flushFrame();

    expect(popup()).toBeNull();
  });
});
