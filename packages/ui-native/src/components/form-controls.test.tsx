import { describe, expect, it } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";

import { renderApp, styleOf } from "#test/render";

import { Control } from "./control";
import { Field, FieldLabel } from "./field";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "./number-field";
import { OTPField } from "./otp-field";
import { PasswordInput } from "./password-input";

const hidden = { includeHiddenElements: true };

describe("NumberField", () => {
  it("steps by its buttons, whose touch area is tall enough", async () => {
    await renderApp(
      <NumberField defaultValue={1} locale="en" min={0}>
        <NumberFieldGroup>
          <NumberFieldDecrement />
          <NumberFieldInput aria-label="Guests" />
          <NumberFieldIncrement />
        </NumberFieldGroup>
      </NumberField>
    );

    const decrease = () => screen.getByRole("button", { name: "Decrease" });
    const slop = decrease().props.hitSlop as { bottom: number; top: number };
    expect(32 + slop.top + slop.bottom).toBeGreaterThanOrEqual(44);

    await fireEvent.press(decrease());

    expect(screen.getByLabelText("Guests")).toHaveProp("value", "0");
    expect(decrease()).toBeDisabled();
    expect(styleOf(decrease()).opacity).toBe(0.5);
  });
});

describe("OTPField", () => {
  const idle = { isTouched: true, isValid: true, isValidating: false };

  it("shows the code in its slots, and a verified one in another colour", async () => {
    await renderApp(
      <OTPField
        aria-label="Code"
        length={2}
        validation={idle}
        value="12"
        verifiedValue="12"
      />
    );
    const success = styleOf(screen.getByText("1", hidden)).color;

    await screen.rerender(
      <OTPField aria-label="Code" length={2} validation={idle} value="12" />
    );

    expect(styleOf(screen.getByText("1", hidden)).color).not.toBe(success);
  });

  it("is busy while a complete code is checked", async () => {
    await renderApp(
      <OTPField
        aria-label="Code"
        length={2}
        testID="field"
        validation={{ ...idle, isValidating: true }}
        value="12"
      />
    );

    expect(screen.getByTestId("field")).toBeBusy();
  });
});

describe("PasswordInput", () => {
  it("shows its password, named by the field around it", async () => {
    await renderApp(
      <Field>
        <FieldLabel>Password</FieldLabel>
        <PasswordInput toggleLabel="Reveal" />
      </Field>
    );
    const input = () => screen.getByLabelText("Password");
    await fireEvent.changeText(input(), "secret");

    expect(input()).toHaveProp("secureTextEntry", true);

    await fireEvent.press(screen.getByRole("button", { name: "Reveal" }));

    expect(input()).toHaveProp("secureTextEntry", false);
    expect(input()).toHaveProp("value", "secret");
  });

  it("fades and locks as a whole while disabled", async () => {
    await renderApp(
      <PasswordInput
        aria-label="Password"
        disabled
        groupClassName="p-1"
        revealed
      />
    );
    const input = screen.getByLabelText("Password");

    expect(input).toHaveProp("editable", false);
    expect(styleOf(input.parent!)).toMatchObject({ opacity: 0.5 });
    expect(screen.getByRole("button")).toBeDisabled();
  });
});

describe("Control.Segmented", () => {
  it("draws its options as segments", async () => {
    await renderApp(
      <Control.Segmented
        defaultValue="left"
        label="Align"
        options={[
          { label: "Left", value: "left" },
          { label: "Right", value: "right" },
        ]}
      />
    );
    const color = (name: string) => styleOf(screen.getByText(name)).color;
    const active = color("Left");

    expect(color("Right")).not.toBe(active);

    await fireEvent.press(screen.getByRole("radio", { name: "Right" }));

    expect(screen.getByRole("radio", { name: "Right" })).toBeChecked();
    expect(color("Right")).toBe(active);
  });
});
