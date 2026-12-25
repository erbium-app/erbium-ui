import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Pressable, Text } from "react-native";

import { Accordion } from "#accordion/index";
import { Checkbox } from "#checkbox/index";
import { Collapsible } from "#collapsible/index";
import { Radio, RadioGroup } from "#radio-group/index";
import { Switch } from "#switch/index";
import { Tabs } from "#tabs/index";
import { ToggleGroup } from "#toggle-group/index";
import { Toggle } from "#toggle/index";

describe("Checkbox", () => {
  it("keeps a composed pressable disabled inside a locked control", async () => {
    await render(
      <Checkbox.Root disabled render={<Pressable disabled={false} />} />
    );
    expect(screen.getByRole("checkbox")).toBeDisabled();
  });

  it("toggles itself, reports why, and shows its mark only when checked", async () => {
    const onCheckedChange = jest.fn<(...args: unknown[]) => void>();

    await render(
      <Checkbox.Root onCheckedChange={onCheckedChange}>
        <Checkbox.Indicator testID="mark" />
      </Checkbox.Root>
    );
    const box = screen.getByRole("checkbox");

    expect(box).not.toBeChecked();
    expect(screen.queryByTestId("mark")).toBeNull();

    await fireEvent.press(box);

    expect(box).toBeChecked();
    expect(screen.getByTestId("mark")).toBeOnTheScreen();
    expect(onCheckedChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: "press" })
    );
  });

  it("follows the consumer while controlled", async () => {
    const onCheckedChange = jest.fn<(...args: unknown[]) => void>();
    await render(
      <Checkbox.Root checked={false} onCheckedChange={onCheckedChange} />
    );
    await fireEvent.press(screen.getByRole("checkbox"));

    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("is mixed while indeterminate, and still shows its mark", async () => {
    await render(
      <Checkbox.Root indeterminate>
        <Checkbox.Indicator testID="mark" />
      </Checkbox.Root>
    );

    expect(screen.getByRole("checkbox")).toBePartiallyChecked();
    expect(screen.getByRole("checkbox")).toHaveProp("data-indeterminate", true);
    expect(screen.getByTestId("mark")).toBeOnTheScreen();
  });

  it.each([{ disabled: true }, { readOnly: true }])(
    "keeps its value when %j",
    async (props) => {
      const onCheckedChange = jest.fn<(...args: unknown[]) => void>();
      await render(
        <Checkbox.Root {...props} onCheckedChange={onCheckedChange} />
      );
      await fireEvent.press(screen.getByRole("checkbox"));

      expect(onCheckedChange).not.toHaveBeenCalled();
    }
  );
});

describe("Switch", () => {
  it("turns on and off and gives its thumb the state", async () => {
    await render(
      <Switch.Root>
        <Switch.Thumb testID="thumb" />
      </Switch.Root>
    );
    await fireEvent.press(screen.getByRole("switch"));

    expect(screen.getByRole("switch")).toBeChecked();
    expect(screen.getByTestId("thumb")).toHaveProp("data-checked", true);

    await fireEvent.press(screen.getByRole("switch"));

    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("keeps its value when the change is cancelled", async () => {
    await render(
      <Switch.Root
        onCheckedChange={(_checked, details) => {
          details.cancel();
        }}
      />
    );
    await fireEvent.press(screen.getByRole("switch"));

    expect(screen.getByRole("switch")).not.toBeChecked();
  });
});

describe("RadioGroup", () => {
  const Options = () => (
    <>
      <Radio.Root aria-label="One" value="one">
        <Radio.Indicator testID="dot" />
      </Radio.Root>
      <Radio.Root aria-label="Two" value="two" />
      <Radio.Root aria-label="Three" disabled value="three" />
    </>
  );

  it("checks one radio at a time", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await render(
      <RadioGroup defaultValue="one" onValueChange={onValueChange}>
        <Options />
      </RadioGroup>
    );

    expect(screen.getByRole("radio", { name: "One" })).toBeChecked();
    expect(screen.getByTestId("dot")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("radio", { name: "Two" }));

    expect(screen.getByRole("radio", { name: "One" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "Two" })).toBeChecked();
    expect(onValueChange).toHaveBeenLastCalledWith("two", expect.anything());
  });

  it("does not report the checked radio again, or a disabled one", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await render(
      <RadioGroup defaultValue="one" onValueChange={onValueChange}>
        <Options />
      </RadioGroup>
    );
    await fireEvent.press(screen.getByRole("radio", { name: "One" }));
    await fireEvent.press(screen.getByRole("radio", { name: "Three" }));

    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("Toggle and ToggleGroup", () => {
  it("stays on until pressed again", async () => {
    await render(<Toggle aria-label="Bold" />);
    await fireEvent.press(screen.getByRole("button"));

    expect(screen.getByRole("button")).toBeSelected();

    await fireEvent.press(screen.getByRole("button"));

    expect(screen.getByRole("button")).not.toBeSelected();
  });

  const group = (props: {
    multiple?: boolean;
    onValueChange: (value: string[]) => void;
  }) => (
    <ToggleGroup defaultValue={["left"]} {...props}>
      <Toggle aria-label="Left" value="left" />
      <Toggle aria-label="Right" value="right" />
    </ToggleGroup>
  );

  it("keeps one on, and lets the last one go off", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await render(group({ onValueChange }));
    await fireEvent.press(screen.getByRole("button", { name: "Right" }));

    expect(onValueChange.mock.lastCall?.[0]).toEqual(["right"]);
    expect(screen.getByRole("button", { name: "Left" })).not.toBeSelected();

    await fireEvent.press(screen.getByRole("button", { name: "Right" }));

    expect(onValueChange.mock.lastCall?.[0]).toEqual([]);
  });

  it("keeps several on with multiple", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await render(group({ multiple: true, onValueChange }));
    await fireEvent.press(screen.getByRole("button", { name: "Right" }));

    expect(onValueChange.mock.lastCall?.[0]).toEqual(["left", "right"]);
  });
});

describe("Collapsible", () => {
  it("mounts its panel while open", async () => {
    await render(
      <Collapsible.Root>
        <Collapsible.Trigger />
        <Collapsible.Panel testID="panel" />
      </Collapsible.Root>
    );

    expect(screen.getByRole("button")).toBeCollapsed();
    expect(screen.queryByTestId("panel")).toBeNull();

    await fireEvent.press(screen.getByRole("button"));

    expect(screen.getByRole("button")).toBeExpanded();
    expect(screen.getByTestId("panel")).toBeOnTheScreen();
  });

  it("hides a panel it keeps mounted", async () => {
    await render(
      <Collapsible.Root>
        <Collapsible.Panel keepMounted testID="panel" />
      </Collapsible.Root>
    );

    expect(
      screen.queryByTestId("panel", { includeHiddenElements: false })
    ).toBeNull();
    expect(
      screen.getByTestId("panel", { includeHiddenElements: true })
    ).toBeOnTheScreen();
  });
});

describe("Accordion", () => {
  const items = ["one", "two"].map((value) => (
    <Accordion.Item key={value} value={value}>
      <Accordion.Header>
        <Accordion.Trigger aria-label={value} />
      </Accordion.Header>
      <Accordion.Panel testID={`${value}-panel`} />
    </Accordion.Item>
  ));

  it("keeps one item open, or several with multiple", async () => {
    const view = await render(
      <Accordion.Root defaultValue={["one"]}>{items}</Accordion.Root>
    );

    await fireEvent.press(screen.getByRole("button", { name: "two" }));

    expect(screen.queryByTestId("one-panel")).toBeNull();
    expect(screen.getByTestId("two-panel")).toBeOnTheScreen();

    await view.rerender(<Accordion.Root multiple>{items}</Accordion.Root>);
    await fireEvent.press(screen.getByRole("button", { name: "one" }));

    expect(screen.getByTestId("one-panel")).toBeOnTheScreen();
    expect(screen.getByTestId("two-panel")).toBeOnTheScreen();
  });

  it("disables every item with the root", async () => {
    await render(<Accordion.Root disabled>{items}</Accordion.Root>);

    for (const trigger of screen.getAllByRole("button")) {
      expect(trigger).toBeDisabled();
    }
  });
});

describe("Tabs", () => {
  const example = (direction?: string) => (
    <Tabs.Root defaultValue="one" testID={direction}>
      <Tabs.List testID="list">
        <Tabs.Tab aria-label="One" value="one" />
        <Tabs.Tab aria-label="Two" value="two" />
        <Tabs.Tab aria-label="Three" disabled value="three" />
        <Tabs.Indicator testID="indicator" />
      </Tabs.List>
      <Tabs.Panel value="one">
        <Text>First</Text>
      </Tabs.Panel>
      <Tabs.Panel value="two">
        <Text>Second</Text>
      </Tabs.Panel>
    </Tabs.Root>
  );

  it("opens the pressed tab's panel", async () => {
    await render(example());

    expect(screen.getByRole("tab", { name: "One" })).toBeSelected();

    await fireEvent.press(screen.getByRole("tab", { name: "Two" }));

    expect(screen.queryByText("First")).toBeNull();
    expect(screen.getByText("Second")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("tab", { name: "Three" }));

    expect(screen.getByText("Second")).toBeOnTheScreen();
  });

  it("places the indicator over the selected tab once it is laid out", async () => {
    await render(example());

    expect(screen.queryByTestId("indicator")).toBeNull();

    await fireEvent(screen.getByRole("tab", { name: "One" }), "layout", {
      nativeEvent: { layout: { height: 30, width: 80, x: 4, y: 2 } },
    });

    expect(screen.getByTestId("indicator")).toHaveStyle({
      height: 30,
      transform: [{ translateX: 4 }, { translateY: 2 }],
      width: 80,
    });
  });
});
