import * as React from "react";
import { I18nManager } from "react-native";
import type { TextInputProps } from "react-native";

import { useDirection } from "#direction/index";
import { useFieldControl } from "#field/index";
import type { ChangeDetails } from "#internal/change-details";
import type { TextInputElement } from "#internal/elements";
import { Part } from "#internal/part";
import type { TextInputPartProps, StateValues } from "#internal/part";
import { useControlledState } from "#internal/use-controlled-state";

interface InputState extends StateValues {
  disabled: boolean;
  filled: boolean;
  focused: boolean;
  invalid: boolean;
}

type InputChangeDetails = ChangeDetails<"input-change">;

interface InputProps extends Omit<
  TextInputPartProps<InputState>,
  "defaultValue" | "value"
> {
  defaultValue?: string | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  /** Marks the value as wrong. A field around the input sets this too. @default false */
  invalid?: boolean | undefined;
  /** Runs with the text on every change. */
  onValueChange?:
    | ((value: string, details: InputChangeDetails) => void)
    | undefined;
  value?: string | undefined;
}

/** A text field that takes its name, hint and state from the `Field` around it. */
const Input = ({
  defaultValue = "",
  editable = true,
  readOnly,
  disabled = false,
  invalid = false,
  onValueChange,
  value: valueProp,
  ...props
}: InputProps) => {
  const ref = React.useRef<TextInputElement>(null);
  const [focused, setFocused] = React.useState(false);
  const direction = useDirection();

  const field = useFieldControl(
    React.useCallback(() => {
      if (!disabled) {
        ref.current?.focus();
      }
    }, [disabled])
  );

  const [value, setValue] = useControlledState<string, "input-change">({
    defaultValue,
    onChange: onValueChange,
    value: valueProp,
  });

  const isDisabled = disabled || field.state.disabled;

  // The platform aligns text for the device's language, not for a subtree in the other direction.
  const directionStyle: TextInputProps["style"] =
    (direction === "rtl") === I18nManager.isRTL
      ? undefined
      : {
          textAlign: direction === "rtl" ? "right" : "left",
          writingDirection: direction,
        };

  const own: TextInputProps = {
    ...field.props,
    "aria-disabled": isDisabled,
    editable: !isDisabled && editable,
    readOnly: isDisabled ? true : readOnly,
    onBlur: () => {
      setFocused(false);
    },
    onChangeText: (text) => {
      setValue(text, "input-change");
    },
    onFocus: () => {
      setFocused(true);
    },
    style: directionStyle,
    value,
  };

  return (
    <Part
      as="input"
      own={own}
      ownRef={ref}
      props={props}
      state={{
        disabled: isDisabled,
        filled: value !== "",
        invalid: invalid || field.state.invalid,
        focused,
      }}
    />
  );
};

export { Input };

export type { InputChangeDetails, InputProps, InputState };
