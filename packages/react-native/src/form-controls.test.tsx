import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { Field } from "#field/index";
import {
  editNumber,
  parseNumber,
  roundTo,
  stepNumber,
} from "#number-field/core";
import { NumberField } from "#number-field/index";
import type { NumberFieldRootProps } from "#number-field/index";
import { normalizeOTP } from "#otp-field/core";
import { OTPField } from "#otp-field/index";
import type { OTPFieldRootProps } from "#otp-field/index";
import { PasswordField } from "#password-field/index";
import { Radio, RadioGroup } from "#radio-group/index";
import { SegmentedControl } from "#segmented-control/index";
import { ToggleGroup } from "#toggle-group/index";
import { Toggle } from "#toggle/index";

type Spy = (...args: unknown[]) => void;

describe("number text", () => {
  it.each([
    ["1234.5", "en", 1234.5],
    ["1,234.5", "en", 1234.5],
    ["1,234", "en", 1234],
    ["1,234,567", "en", 1_234_567],
    ["1,5", "en", 1.5],
    ["1.234,56", "en", 1234.56],
    ["1.234", "de", 1234],
    ["1.234.567", "de", 1_234_567],
    ["1,5", "de", 1.5],
    ["-€5.20", "en", -5.2],
    [".5", "en", 0.5],
    ["Rs.500", "en", 500],
    ["5.", "en", 5],
    ["-0", "en", 0],
    ["۱۲٫۵", "fa", 12.5],
    ["١٢", "en", 12],
    ["-", "en", null],
    ["abc", "en", null],
  ])("reads %s in %s", (text, locale, value) => {
    expect(parseNumber(text, locale, undefined)).toBe(value);
  });

  it("reads and shows a percentage as people write it", () => {
    const percent = { style: "percent" } as const;

    expect(parseNumber("7", "en", percent)).toBe(0.07);
    expect(editNumber(0.07, "en", percent)).toBe("7");
  });

  it("edits without groups or exponents, in the locale's digits", () => {
    expect(editNumber(1234.5, "de", undefined)).toBe("1234,5");
    expect(editNumber(1e-7, "en", undefined)).toBe("0.0000001");
    expect(editNumber(12.5, "fa", undefined)).toBe("۱۲٫۵");
  });

  it("steps without fraction noise, inside the range", () => {
    const options = {
      direction: 1,
      max: 10,
      min: 0,
      snap: false,
      step: 0.1,
    } as const;

    expect(stepNumber(0.2, options)).toBe(0.3);
    expect(stepNumber(null, { ...options, min: 5 })).toBe(5);
    expect(stepNumber(10, options)).toBe(10);
    expect(stepNumber(7, { ...options, snap: true, step: 5 })).toBe(10);
    expect(
      stepNumber(7, { ...options, direction: -1, snap: true, step: 5 })
    ).toBe(5);
    expect(stepNumber(0.3, { ...options, snap: true })).toBe(0.4);
    expect(roundTo(1.239, 2)).toBe(1.24);
  });
});

describe("NumberField", () => {
  const Example = (props: NumberFieldRootProps) => (
    <NumberField.Root locale="en" {...props}>
      <NumberField.Group>
        <NumberField.Decrement />
        <NumberField.Input aria-label="Amount" />
        <NumberField.Increment />
      </NumberField.Group>
    </NumberField.Root>
  );

  const input = () => screen.getByLabelText("Amount");
  const increase = () => screen.getByRole("button", { name: "Increase" });
  const decrease = () => screen.getByRole("button", { name: "Decrease" });

  it("shows plain digits while editing and formats them after", async () => {
    const onValueChange = jest.fn<Spy>();
    const onValueCommitted = jest.fn<Spy>();
    await render(
      <Example
        defaultValue={1234}
        onValueChange={onValueChange}
        onValueCommitted={onValueCommitted}
      />
    );

    expect(input()).toHaveProp("value", "1,234");

    await fireEvent(input(), "focus");
    expect(input()).toHaveProp("value", "1234");

    await fireEvent.changeText(input(), "56789.");
    expect(input()).toHaveProp("value", "56789.");
    expect(onValueChange).toHaveBeenLastCalledWith(
      56_789,
      expect.objectContaining({ reason: "input-change" })
    );

    await fireEvent(input(), "blur");
    expect(input()).toHaveProp("value", "56,789");
    expect(onValueCommitted.mock.calls).toEqual([[56_789]]);
  });

  it("reports a value in range while the text stays as typed", async () => {
    const onValueChange = jest.fn<Spy>();
    await render(<Example max={10} min={0} onValueChange={onValueChange} />);

    await fireEvent(input(), "focus");
    await fireEvent.changeText(input(), "25");

    expect(onValueChange.mock.calls[0]?.[0]).toBe(10);
    expect(input()).toHaveProp("value", "25");

    await fireEvent(input(), "blur");
    expect(input()).toHaveProp("value", "10");
  });

  it("empties, and rounds to the format when it loses focus", async () => {
    const onValueCommitted = jest.fn<Spy>();
    await render(
      <Example
        defaultValue={1}
        format={{ maximumFractionDigits: 2 }}
        onValueCommitted={onValueCommitted}
      />
    );

    await fireEvent(input(), "focus");
    await fireEvent.changeText(input(), "1.239");
    await fireEvent(input(), "blur");
    await fireEvent(input(), "focus");
    await fireEvent.changeText(input(), "");
    await fireEvent(input(), "blur");

    expect(onValueCommitted.mock.calls).toEqual([[1.24], [null]]);
  });

  it("steps, also while the text is being edited, and stops at the ends", async () => {
    await render(<Example defaultValue={8} max={10} min={0} step={2} />);

    await fireEvent(input(), "focus");
    await fireEvent.press(increase());

    expect(input()).toHaveProp("value", "10");
    expect(increase()).toBeDisabled();

    await fireEvent.press(decrease());
    expect(input()).toHaveProp("value", "8");
  });

  it("ends a held step when the field becomes read-only", async () => {
    const onValueCommitted = jest.fn<Spy>();

    const view = await render(
      <Example defaultValue={2} onValueCommitted={onValueCommitted} />
    );

    await fireEvent(increase(), "longPress");
    await act(async () => {
      await jest.advanceTimersByTimeAsync(60);
    });
    await view.rerender(
      <Example onValueCommitted={onValueCommitted} readOnly />
    );
    await act(async () => {
      await jest.advanceTimersByTimeAsync(600);
    });
    expect(input()).toHaveProp("value", "3");
    expect(onValueCommitted.mock.calls).toEqual([[3]]);
  });

  it("keeps stepping while a button is held, and commits once", async () => {
    const onValueCommitted = jest.fn<Spy>();
    await render(<Example onValueCommitted={onValueCommitted} />);

    await fireEvent(increase(), "longPress");
    await act(async () => {
      await jest.advanceTimersByTimeAsync(60 * 4);
    });
    await fireEvent(increase(), "pressOut");
    await act(async () => {
      await jest.advanceTimersByTimeAsync(600);
    });

    // An empty field starts at 0.
    expect(input()).toHaveProp("value", "3");
    expect(onValueCommitted.mock.calls).toEqual([[3]]);
  });

  it("returns to its owner's value when that does not change", async () => {
    await render(<Example value={5} />);
    await fireEvent(input(), "focus");
    await fireEvent.changeText(input(), "56");

    expect(input()).toHaveProp("value", "5");
  });

  it("takes its name and state from a field", async () => {
    await render(
      <Field.Root disabled>
        <Field.Label>Guests</Field.Label>
        <NumberField.Root>
          <NumberField.Input />
          <NumberField.Increment />
        </NumberField.Root>
      </Field.Root>
    );

    expect(screen.getByLabelText("Guests")).toHaveProp("editable", false);
    expect(increase()).toBeDisabled();
  });
});

describe("OTPField", () => {
  const Example = (props: Partial<OTPFieldRootProps>) => (
    <OTPField.Root aria-label="Code" length={4} {...props}>
      {[0, 1, 2, 3].map((index) => (
        <OTPField.Input index={index} key={index} testID={`slot-${index}`}>
          {({ character }) => <Text>{character}</Text>}
        </OTPField.Input>
      ))}
    </OTPField.Root>
  );

  const input = () => screen.getByLabelText("Code");

  const slot = (index: number) =>
    screen.getByTestId(`slot-${index}`, { includeHiddenElements: true });

  it("keeps only the characters that count", () => {
    const options = {
      length: 4,
      normalizeValue: undefined,
      validationType: "numeric",
    } as const;

    expect(normalizeOTP("12 34", options)).toEqual({
      rejected: false,
      value: "1234",
    });
    expect(normalizeOTP("1-2", options)).toEqual({
      rejected: true,
      value: "12",
    });
    expect(normalizeOTP("۱۲۳۴۵", options)).toEqual({
      rejected: true,
      value: "1234",
    });
    expect(
      normalizeOTP("ab1", {
        ...options,
        normalizeValue: (value) => value.toUpperCase(),
        validationType: "alphanumeric",
      }).value
    ).toBe("AB1");
  });

  it("fills its slots from one input and says when the code is complete", async () => {
    const onValueChange = jest.fn<Spy>();
    const onValueComplete = jest.fn<Spy>();
    const onValueInvalid = jest.fn<Spy>();
    await render(
      <Example
        onValueChange={onValueChange}
        onValueComplete={onValueComplete}
        onValueInvalid={onValueInvalid}
      />
    );

    await fireEvent(input(), "focus");
    expect(slot(0)).toHaveProp("data-active", true);

    await fireEvent.changeText(input(), "1x");
    expect(onValueInvalid.mock.calls).toEqual([["1x"]]);
    expect(slot(0)).toHaveProp("data-filled", true);
    expect(slot(1)).toHaveProp("data-active", true);

    await fireEvent.changeText(input(), "12 34");
    expect(onValueComplete.mock.calls).toEqual([["1234"]]);
    expect(slot(3)).toHaveProp("data-active", true);

    await fireEvent.changeText(input(), "123");
    expect(onValueChange).toHaveBeenLastCalledWith(
      "123",
      expect.objectContaining({ reason: "input-clear" })
    );
    expect(slot(3)).toHaveProp("data-filled", false);
  });

  it("masks its characters, and cannot be edited while disabled", async () => {
    await render(<Example defaultValue="12" disabled mask />);

    expect(
      screen.getAllByText("•", { includeHiddenElements: true })
    ).toHaveLength(2);
    expect(input()).toHaveProp("editable", false);
    expect(input()).toHaveProp("secureTextEntry", true);
  });
});

describe("PasswordField", () => {
  it("shows the password and hides it again", async () => {
    const onRevealedChange = jest.fn<Spy>();
    await render(
      <PasswordField.Root onRevealedChange={onRevealedChange}>
        <PasswordField.Group>
          <PasswordField.Input aria-label="Password" />
          <PasswordField.Toggle />
        </PasswordField.Group>
      </PasswordField.Root>
    );
    const toggle = () => screen.getByRole("button", { name: "Show password" });

    expect(screen.getByLabelText("Password")).toHaveProp(
      "secureTextEntry",
      true
    );

    await fireEvent.press(toggle());

    expect(toggle()).toBeSelected();
    expect(screen.getByLabelText("Password")).toHaveProp(
      "secureTextEntry",
      false
    );
    expect(onRevealedChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: "toggle-press" })
    );
  });

  it("disables the input and the toggle together", async () => {
    await render(
      <PasswordField.Root disabled>
        <PasswordField.Input aria-label="Password" />
        <PasswordField.Toggle />
      </PasswordField.Root>
    );

    expect(screen.getByLabelText("Password")).toHaveProp("editable", false);
    expect(screen.getByRole("button")).toBeDisabled();
  });
});

describe("SegmentedControl", () => {
  const lay = async (name: string, x: number) => {
    await fireEvent(screen.getByText(name).parent!, "layout", {
      nativeEvent: { layout: { height: 20, width: 50, x, y: 2 } },
    });
  };

  it("moves its mark to the checked radio", async () => {
    const onValueChange = jest.fn<Spy>();
    await render(
      <SegmentedControl.Root
        testID="control"
        render={
          <RadioGroup defaultValue="month" onValueChange={onValueChange} />
        }
      >
        <SegmentedControl.Indicator testID="mark" />
        <SegmentedControl.Item render={<Radio.Root value="month" />}>
          {({ active }) => <Text>{active ? "Month on" : "Month"}</Text>}
        </SegmentedControl.Item>
        <SegmentedControl.Item render={<Radio.Root value="year" />}>
          <Text>Year</Text>
        </SegmentedControl.Item>
      </SegmentedControl.Root>
    );

    expect(screen.getByTestId("control")).toHaveProp("role", "radiogroup");
    expect(screen.getByTestId("control")).toHaveProp("data-active", true);
    expect(screen.queryByTestId("mark")).toBeNull();

    await lay("Month on", 2);
    await lay("Year", 52);

    expect(screen.getByTestId("mark")).toHaveStyle({
      transform: [{ translateX: 2 }, { translateY: 2 }],
      width: 50,
    });

    await fireEvent.press(screen.getByText("Year"));

    expect(onValueChange.mock.calls[0]?.[0]).toBe("year");
    expect(screen.getAllByRole("radio")[1]).toBeChecked();
    expect(screen.getByTestId("mark")).toHaveStyle({
      transform: [{ translateX: 52 }, { translateY: 2 }],
    });
  });

  it("loses its mark when a mode is cleared", async () => {
    await render(
      <SegmentedControl.Root render={<ToggleGroup defaultValue={["pen"]} />}>
        <SegmentedControl.Indicator testID="mark" />
        <SegmentedControl.Item render={<Toggle value="pen" />}>
          <Text>Pen</Text>
        </SegmentedControl.Item>
      </SegmentedControl.Root>
    );
    await lay("Pen", 0);
    expect(screen.getByTestId("mark")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button"));
    expect(screen.queryByTestId("mark")).toBeNull();
  });

  it("takes the current segment from `active` without a behavior", async () => {
    await render(
      <SegmentedControl.Root>
        <SegmentedControl.Item active>
          <Text>Home</Text>
        </SegmentedControl.Item>
        <SegmentedControl.Item>
          <Text>Profile</Text>
        </SegmentedControl.Item>
      </SegmentedControl.Root>
    );

    expect(screen.getAllByRole("button")[0]).toBeSelected();
    expect(screen.getAllByRole("button")[1]).toHaveProp("data-active", false);
  });
});
