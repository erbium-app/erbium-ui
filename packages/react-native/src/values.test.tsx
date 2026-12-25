import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, View } from "react-native";

import { Avatar } from "#avatar/index";
import { Button } from "#button/index";
import { Checkbox } from "#checkbox/index";
import { DirectionProvider } from "#direction/index";
import { Field } from "#field/index";
import { Input } from "#input/index";
import { Meter } from "#meter/index";
import { Progress } from "#progress/index";
import { moveThumb, nearestThumb, snapToStep } from "#slider/core";
import { Slider } from "#slider/index";
import type { SliderRootProps, SliderValue } from "#slider/index";
import { Switch } from "#switch/index";
import { Table } from "#table/index";
import { placeViews } from "#test/layout";
import { Toolbar } from "#toolbar/index";

describe("slider math", () => {
  it("rounds to steps without fraction noise", () => {
    expect(snapToStep(0.31, 0, 1, 0.1)).toBe(0.3);
    expect(snapToStep(7, 1, 10, 4)).toBe(9);
    expect(snapToStep(0.0000004, 0, 1, 1e-7)).toBe(4e-7);
    expect(snapToStep(99, 0, 100, 30)).toBe(90);
    expect(snapToStep(100, 0, 100, 30)).toBe(100);
  });

  it("picks the thumb that can move towards the press", () => {
    expect(nearestThumb([20, 80], 30)).toBe(0);
    expect(nearestThumb([50, 50], 60)).toBe(1);
    expect(nearestThumb([50, 50], 40)).toBe(0);
  });

  it("keeps thumbs in order and apart", () => {
    const options = { gap: 10, max: 100, min: 0, step: 1 };

    expect(moveThumb([20, 60], 0, 90, options)).toEqual([50, 60]);
    expect(moveThumb([20, 60], 1, 0, options)).toEqual([20, 30]);
  });
});

describe("Slider", () => {
  const Example = <T extends SliderValue = number>(
    props: SliderRootProps<T>
  ) => (
    <Slider.Root {...props}>
      <Slider.Label>Volume</Slider.Label>
      <Slider.Control testID="control">
        <Slider.Track testID="track">
          <Slider.Indicator testID="indicator" />
        </Slider.Track>
        <Slider.Thumb />
      </Slider.Control>
      <Slider.Value testID="value" />
    </Slider.Root>
  );

  const at = (pageX: number) => ({ nativeEvent: { pageX, pageY: 0 } });

  const touch = async (kind: "Grant" | "Move" | "Release", pageX: number) => {
    await fireEvent(
      screen.getByTestId("control"),
      `responder${kind}`,
      at(pageX)
    );
  };

  it("jumps to a press, follows the drag, and commits once", async () => {
    placeViews({ track: { height: 40, width: 200, x: 100, y: 0 } });
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    const onValueCommitted = jest.fn<(...args: unknown[]) => void>();
    await render(
      <Example
        onValueChange={onValueChange}
        onValueCommitted={onValueCommitted}
      />
    );
    await touch("Grant", 150);

    expect(onValueChange).toHaveBeenLastCalledWith(
      25,
      expect.objectContaining({ reason: "track-press" })
    );

    await touch("Move", 200);
    await touch("Move", 900);

    expect(onValueChange).toHaveBeenLastCalledWith(
      100,
      expect.objectContaining({ reason: "drag" })
    );
    expect(onValueCommitted).not.toHaveBeenCalled();

    await touch("Release", 900);

    expect(onValueCommitted.mock.calls).toEqual([[100]]);
    expect(screen.getByTestId("indicator")).toHaveStyle({ width: "100%" });
  });

  it("ignores a measurement that arrives after release", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await render(<Example onValueChange={onValueChange} />);
    let finish = () => {};

    jest
      .mocked(View.prototype.measureInWindow)
      .mockImplementationOnce(
        (
          callback: (
            x: number,
            y: number,
            width: number,
            height: number
          ) => void
        ) => {
          finish = () => {
            callback(0, 0, 100, 40);
          };
        }
      );
    await touch("Grant", 50);
    await touch("Release", 50);
    finish();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("runs from the right in right-to-left text", async () => {
    placeViews({ track: { height: 40, width: 200, x: 0, y: 0 } });
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await render(
      <DirectionProvider direction="rtl">
        <Example onValueChange={onValueChange} />
      </DirectionProvider>
    );
    await touch("Grant", 50);

    expect(onValueChange.mock.lastCall?.[0]).toBe(75);
  });

  it("reports the reachable range of each thumb", async () => {
    await render(
      <Slider.Root defaultValue={[20, 70]} minStepsBetweenValues={2} step={5}>
        <Slider.Control>
          <Slider.Thumb index={0} />
          <Slider.Thumb index={1} />
        </Slider.Control>
      </Slider.Root>
    );
    const [lower, upper] = screen.getAllByRole("slider");
    expect(lower).toHaveAccessibilityValue({ min: 0, max: 60, now: 20 });
    expect(upper).toHaveAccessibilityValue({ min: 30, max: 100, now: 70 });
  });

  it("moves the nearer thumb of a range", async () => {
    placeViews({ track: { height: 40, width: 100, x: 0, y: 0 } });
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await render(
      <Example<readonly number[]>
        defaultValue={[20, 60]}
        onValueChange={onValueChange}
      />
    );
    await touch("Grant", 70);

    expect(onValueChange.mock.lastCall?.[0]).toEqual([20, 70]);
  });

  it("steps for screen readers, with whole numbers for a fractional range", async () => {
    const onValueCommitted = jest.fn<(...args: unknown[]) => void>();
    await render(
      <Example
        defaultValue={0.5}
        max={1}
        onValueCommitted={onValueCommitted}
        step={0.1}
      />
    );
    const thumb = screen.getByRole("slider", { name: "Volume" });

    expect(thumb).toHaveAccessibilityValue({
      max: 100,
      min: 0,
      now: 50,
      text: "0.5",
    });

    await fireEvent(thumb, "accessibilityAction", {
      nativeEvent: { actionName: "activate" },
    });
    expect(onValueCommitted).not.toHaveBeenCalled();

    await fireEvent(thumb, "accessibilityAction", {
      nativeEvent: { actionName: "increment" },
    });

    expect(screen.getByTestId("value")).toHaveTextContent("0.6");
    expect(onValueCommitted).toHaveBeenCalledWith(0.6);
  });

  it("stops a drag as soon as the owner disables the control", async () => {
    placeViews({ track: { height: 40, width: 100, x: 0, y: 0 } });
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    const view = await render(<Example onValueChange={onValueChange} />);
    await touch("Grant", 25);
    await view.rerender(<Example disabled onValueChange={onValueChange} />);
    await touch("Move", 75);
    await touch("Release", 75);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("control")).toHaveProp("data-dragging", false);
  });

  it("leaves touches alone while disabled, and keeps them from a list otherwise", async () => {
    const view = await render(<Example disabled />);

    expect(
      screen.getByTestId("control").props.onStartShouldSetResponder()
    ).toBe(false);

    await view.rerender(<Example />);

    expect(
      screen.getByTestId("control").props.onStartShouldSetResponder()
    ).toBe(true);
    expect(
      screen.getByTestId("control").props.onResponderTerminationRequest()
    ).toBe(false);
  });
});

describe("Field and Input", () => {
  it("names the control and reads its error before its description", async () => {
    await render(
      <Field.Root invalid required>
        <Field.Label>Name</Field.Label>
        <Input />
        <Field.Description>As on your card.</Field.Description>
        <Field.Error>Enter a name.</Field.Error>
      </Field.Root>
    );
    const input = screen.getByLabelText("Name, required");

    expect(input).toHaveProp(
      "accessibilityHint",
      "Enter a name. As on your card."
    );
    expect(input).toHaveProp("data-invalid", true);
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
      "Enter a name."
    );
  });

  it("shows the error only while invalid", async () => {
    const field = (invalid: boolean) => (
      <Field.Root invalid={invalid}>
        <Field.Error>Wrong</Field.Error>
      </Field.Root>
    );

    const view = await render(field(false));

    expect(screen.queryByText("Wrong")).toBeNull();

    await view.rerender(field(true));

    expect(screen.getByText("Wrong")).toBeOnTheScreen();
  });

  it.each([{ disabled: true }, { readOnly: true }])(
    "respects %p on label presses",
    async (props) => {
      const onCheckedChange = jest.fn<(...args: unknown[]) => void>();
      await render(
        <>
          <Field.Root>
            <Field.Label>Agree</Field.Label>
            <Checkbox.Root {...props} onCheckedChange={onCheckedChange} />
          </Field.Root>
          <Field.Root>
            <Field.Label>Notify</Field.Label>
            <Switch.Root {...props} onCheckedChange={onCheckedChange} />
          </Field.Root>
        </>
      );
      await fireEvent.press(screen.getByText("Agree"));
      await fireEvent.press(screen.getByText("Notify"));
      expect(onCheckedChange).not.toHaveBeenCalled();
    }
  );

  it("toggles a checkbox from its label", async () => {
    await render(
      <Field.Root>
        <Checkbox.Root />
        <Field.Label>Agree</Field.Label>
      </Field.Root>
    );
    await fireEvent.press(screen.getByText("Agree"));

    expect(screen.getByRole("checkbox", { name: "Agree" })).toBeChecked();
  });

  it("edits, reports, and tracks focus", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await render(<Input onValueChange={onValueChange} testID="input" />);
    const input = screen.getByTestId("input");
    await fireEvent(input, "focus");

    expect(input).toHaveProp("data-focused", true);

    await fireEvent.changeText(input, "Ada");

    expect(onValueChange).toHaveBeenCalledWith("Ada", expect.anything());
    expect(input).toHaveDisplayValue("Ada");
    expect(input).toHaveProp("data-filled", true);
  });

  it("keeps a controlled value and stops editing while disabled", async () => {
    const view = await render(<Input testID="input" value="Ada" />);
    await fireEvent.changeText(screen.getByTestId("input"), "Bob");

    expect(screen.getByTestId("input")).toHaveDisplayValue("Ada");

    await view.rerender(<Input disabled testID="input" value="Ada" />);

    expect(screen.getByTestId("input")).toBeDisabled();
  });

  it("keeps a disabled field locked with explicit input defaults", async () => {
    await render(
      <Field.Root disabled>
        <Input editable readOnly={false} testID="locked" />
      </Field.Root>
    );
    expect(screen.getByTestId("locked")).toHaveProp("editable", false);
    expect(screen.getByTestId("locked")).toHaveProp("readOnly", true);
  });

  it("aligns text for a subtree in the other direction", async () => {
    await render(
      <DirectionProvider direction="rtl">
        <Input testID="input" />
      </DirectionProvider>
    );

    expect(screen.getByTestId("input")).toHaveStyle({
      textAlign: "right",
      writingDirection: "rtl",
    });
  });
});

describe("Progress and Meter", () => {
  it("tells its value in words and numbers", async () => {
    await render(
      <Progress.Root value={0.5} max={2}>
        <Progress.Label>Upload</Progress.Label>
        <Progress.Track>
          <Progress.Indicator testID="bar" />
        </Progress.Track>
        <Progress.Value testID="value" />
      </Progress.Root>
    );
    const bar = screen.getByRole("progressbar", { name: "Upload" });

    expect(bar).toHaveAccessibilityValue({
      max: 100,
      min: 0,
      now: 25,
      text: "25%",
    });
    expect(screen.getByTestId("bar")).toHaveStyle({ width: "25%" });
    expect(screen.getByTestId("value")).toHaveTextContent("25%");
  });

  it("drops the old name when a label unmounts", async () => {
    const view = await render(
      <Meter.Root value={10}>
        <Meter.Label>Storage</Meter.Label>
      </Meter.Root>
    );

    expect(screen.getByRole("meter", { name: "Storage" })).toBeTruthy();
    await view.rerender(<Meter.Root value={10} />);
    expect(screen.queryByRole("meter", { name: "Storage" })).toBeNull();
  });

  it.each([Number.NaN, Infinity, -Infinity])(
    "treats %s as unknown progress",
    async (value) => {
      await render(
        <Progress.Root testID="p" value={value}>
          <Progress.Value testID="text" />
        </Progress.Root>
      );
      expect(screen.getByTestId("p")).toBeBusy();
      expect(screen.getByTestId("text")).toBeEmptyElement();
    }
  );

  it("is busy without a value and complete at the maximum", async () => {
    const view = await render(<Progress.Root testID="p" value={null} />);

    expect(screen.getByTestId("p")).toBeBusy();
    expect(screen.getByTestId("p")).toHaveProp("data-indeterminate", true);

    await view.rerender(<Progress.Root testID="p" value={100} />);

    expect(screen.getByTestId("p")).toHaveProp("data-complete", true);
  });

  it("formats a meter's own number and keeps the bar in range", async () => {
    await render(
      <Meter.Root format={{ maximumFractionDigits: 0 }} max={10} value={12}>
        <Meter.Indicator testID="bar" />
        <Meter.Value testID="value" />
      </Meter.Root>
    );

    expect(screen.getByTestId("value")).toHaveTextContent("12");
    expect(screen.getByTestId("bar")).toHaveStyle({ width: "100%" });
  });
});

describe("Avatar", () => {
  const avatar = (src?: string) => (
    <Avatar.Root>
      <Avatar.Image src={src} testID="image" />
      <Avatar.Fallback testID="fallback" />
    </Avatar.Root>
  );

  it("reveals the fallback immediately when its delay is removed", async () => {
    const view = await render(
      <Avatar.Root>
        <Avatar.Fallback delay={10_000} testID="fallback" />
      </Avatar.Root>
    );

    expect(screen.queryByTestId("fallback")).toBeNull();
    await view.rerender(
      <Avatar.Root>
        <Avatar.Fallback testID="fallback" />
      </Avatar.Root>
    );
    expect(screen.getByTestId("fallback")).toBeTruthy();
  });

  it("shows the fallback until the picture loads", async () => {
    await render(avatar("https://example.com/a.png"));

    expect(screen.getByTestId("fallback")).toBeOnTheScreen();

    await fireEvent(screen.getByTestId("image"), "load", {});

    expect(screen.queryByTestId("fallback")).toBeNull();
  });

  it("returns to the fallback on an error, and tries a new picture", async () => {
    const view = await render(avatar("https://example.com/a.png"));
    await fireEvent(screen.getByTestId("image"), "error", {});

    expect(screen.queryByTestId("image")).toBeNull();
    expect(screen.getByTestId("fallback")).toBeOnTheScreen();

    await view.rerender(avatar("https://example.com/b.png"));

    expect(screen.getByTestId("image")).toBeOnTheScreen();
  });

  it("shows the fallback without a picture", async () => {
    await render(avatar());

    expect(screen.queryByTestId("image")).toBeNull();
    expect(screen.getByTestId("fallback")).toBeOnTheScreen();
  });
});

describe("Button, Toolbar and Table", () => {
  it("takes no presses while disabled but stays readable", async () => {
    const onPress = jest.fn<(...args: unknown[]) => void>();
    await render(<Button disabled onPress={onPress} />);
    await fireEvent.press(screen.getByRole("button"));

    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole("button")).toHaveProp("accessible", true);
  });

  it("disables a toolbar's buttons together and crosses it with its line", async () => {
    await render(
      <Toolbar.Root disabled>
        <Toolbar.Button />
        <Toolbar.Separator testID="line" />
      </Toolbar.Root>
    );

    expect(screen.getByRole("button")).toBeDisabled();
    expect(screen.getByTestId("line")).toHaveProp(
      "data-orientation",
      "vertical"
    );
  });

  it("gives a table its roles", async () => {
    await render(
      <Table.Root testID="table">
        <Table.Row testID="row">
          <Table.Cell testID="cell" />
        </Table.Row>
      </Table.Root>
    );

    expect(screen.getByTestId("table")).toHaveProp("role", "table");
    expect(screen.getByTestId("row")).toHaveProp("role", "row");
    expect(screen.getByTestId("cell")).toHaveProp("role", "cell");
  });
});
