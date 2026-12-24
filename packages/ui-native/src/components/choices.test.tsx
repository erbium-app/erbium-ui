import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";

import { renderApp, styleOf } from "#test/render";

import { Checkbox, CheckboxGroup } from "./checkbox";
import { RadioGroup, RadioGroupItem } from "./radio-group";
import { Slider } from "./slider";
import { Switch } from "./switch";
import { Toggle } from "./toggle";
import { ToggleGroup, ToggleGroupItem } from "./toggle-group";

describe("Checkbox", () => {
  it("fills when it is on", async () => {
    await renderApp(<Checkbox aria-label="Agree" />);

    const box = () => screen.getByRole("checkbox", { name: "Agree" });
    const off = styleOf(box()).backgroundColor;

    expect(box()).not.toBeChecked();

    await fireEvent.press(box());

    expect(box()).toBeChecked();
    expect(styleOf(box()).backgroundColor).not.toBe(off);
  });

  it("stays as its owner says", async () => {
    const onCheckedChange = jest.fn<(...args: unknown[]) => void>();
    await renderApp(
      <Checkbox
        aria-label="Agree"
        checked={false}
        onCheckedChange={onCheckedChange}
      />
    );

    await fireEvent.press(screen.getByRole("checkbox"));

    expect(onCheckedChange.mock.calls[0]?.[0]).toBe(true);
    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("shares a list of values in a group", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await renderApp(
      <CheckboxGroup defaultValue={["mail"]} onValueChange={onValueChange}>
        <Checkbox aria-label="Mail" value="mail" />
        <Checkbox aria-label="Push" value="push" />
      </CheckboxGroup>
    );

    await fireEvent.press(screen.getByRole("checkbox", { name: "Push" }));
    await fireEvent.press(screen.getByRole("checkbox", { name: "Mail" }));

    expect(onValueChange.mock.calls).toEqual([[["mail", "push"]], [["push"]]]);
    expect(screen.getByRole("checkbox", { name: "Mail" })).not.toBeChecked();
  });
});

describe("RadioGroup", () => {
  it("moves the choice", async () => {
    await renderApp(
      <RadioGroup aria-label="Plan" defaultValue="free">
        <RadioGroupItem aria-label="Free" value="free" />
        <RadioGroupItem aria-label="Pro" value="pro" />
      </RadioGroup>
    );

    await fireEvent.press(screen.getByRole("radio", { name: "Pro" }));

    expect(screen.getByRole("radio", { name: "Pro" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Free" })).not.toBeChecked();
  });
});

describe("Switch", () => {
  it("turns on, with a touch area larger than itself", async () => {
    await renderApp(<Switch aria-label="Wi-Fi" />);

    const control = screen.getByRole("switch", { name: "Wi-Fi" });
    const { height } = styleOf(control);
    const slop = control.props.hitSlop as { bottom: number; top: number };

    expect(Number(height) + slop.top + slop.bottom).toBeGreaterThanOrEqual(44);

    await fireEvent.press(control);

    expect(screen.getByRole("switch")).toBeChecked();
  });
});

describe("Slider", () => {
  it("draws a thumb for each value", async () => {
    await renderApp(<Slider aria-label="Price" defaultValue={[20, 60]} />);

    const thumbs = screen.getAllByRole("slider");

    expect(thumbs.map((thumb) => thumb.props.accessibilityValue.now)).toEqual([
      20, 60,
    ]);
    expect(styleOf(thumbs[0]!)).toMatchObject({ start: "20%", width: 16 });
  });
});

describe("Toggle", () => {
  it("raises while it is on", async () => {
    await renderApp(<Toggle aria-label="Bold">B</Toggle>);
    const toggle = () => screen.getByRole("button", { name: "Bold" });
    const flat = styleOf(toggle()).boxShadow;

    await fireEvent.press(toggle());

    expect(toggle()).toBeSelected();
    expect(styleOf(toggle()).boxShadow).not.toBe(flat);
  });

  it("joins into one shape without spacing", async () => {
    await renderApp(
      <ToggleGroup spacing={0} variant="outline">
        <ToggleGroupItem value="a">A</ToggleGroupItem>
        <ToggleGroupItem value="b">B</ToggleGroupItem>
        <ToggleGroupItem value="c">C</ToggleGroupItem>
      </ToggleGroup>
    );

    const [first, middle, last] = ["A", "B", "C"].map((name) =>
      styleOf(screen.getByRole("button", { name }))
    );

    expect(first).toMatchObject({ borderEndEndRadius: 0, borderRadius: 10 });
    expect(first).not.toHaveProperty("borderStartStartRadius");
    expect(middle).toMatchObject({
      borderEndEndRadius: 0,
      borderStartStartRadius: 0,
    });
    expect(last).toMatchObject({ borderStartStartRadius: 0 });
    expect(last).not.toHaveProperty("borderEndEndRadius");
  });
});
