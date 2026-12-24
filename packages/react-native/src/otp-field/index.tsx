import * as React from "react";
import { StyleSheet } from "react-native";
import type { TextInputProps, ViewProps } from "react-native";

import { useFieldControl } from "#field/index";
import { Input as TextField } from "#input/index";
import type { InputState } from "#input/index";
import type { ChangeDetails } from "#internal/change-details";
import { createPartContext } from "#internal/context";
import { isFunction, Part } from "#internal/part";
import type {
  StateValues,
  TextInputPartProps,
  ViewPartProps,
} from "#internal/part";
import { useControlledState } from "#internal/use-controlled-state";

import { charactersOf, normalizeOTP } from "./core";
import type { OTPValidationType } from "./core";

interface OTPFieldState extends StateValues {
  /** Whether every slot is filled. */
  complete: boolean;
  disabled: boolean;
  focused: boolean;
  invalid: boolean;
  readOnly: boolean;
}

interface OTPFieldInputState extends OTPFieldState {
  /** Whether the next character goes here. */
  active: boolean;
  /** The character in the slot, masked if the field is, or an empty string. */
  character: string;
  filled: boolean;
}

type OTPFieldChangeDetails = ChangeDetails<"input-change" | "input-clear">;

interface OTPFieldRootProps extends Omit<
  ViewPartProps<OTPFieldState>,
  "onBlur" | "onFocus"
> {
  /** The name of the field. A field around it sets this too. */
  "aria-label"?: string | undefined;
  /** @default false */
  autoFocus?: boolean | undefined;
  defaultValue?: string | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  /** The keyboard. By default it follows `validationType`. */
  inputMode?: TextInputProps["inputMode"];
  /** Props for the text input that takes the typing. */
  inputProps?: Omit<TextInputPartProps<InputState>, "defaultValue" | "value">;
  /** @default false */
  invalid?: boolean | undefined;
  /** How many characters the code has. */
  length: number;
  /** Shows dots instead of the characters. @default false */
  mask?: boolean | undefined;
  /** Changes a value after filtering, such as to upper case. Applying it twice must change nothing. */
  normalizeValue?: ((value: string) => string) | undefined;
  onBlur?: TextInputProps["onBlur"];
  onFocus?: TextInputProps["onFocus"];
  onValueChange?:
    | ((value: string, details: OTPFieldChangeDetails) => void)
    | undefined;
  /** Runs when the last slot fills. */
  onValueComplete?: ((value: string) => void) | undefined;
  /** Runs with the text as typed when some of it was refused. */
  onValueInvalid?: ((text: string) => void) | undefined;
  /** @default false */
  readOnly?: boolean | undefined;
  /** Which characters count. @default "numeric" */
  validationType?: OTPValidationType | undefined;
  value?: string | undefined;
}

interface OTPFieldInputProps extends Omit<
  ViewPartProps<OTPFieldInputState>,
  "children"
> {
  children?: React.ReactNode | ((state: OTPFieldInputState) => React.ReactNode);
  /** Its place in the code, from 0. */
  index: number;
}

interface OTPFieldContext {
  characters: readonly string[];
  length: number;
  mask: boolean;
  state: OTPFieldState;
}

const [Context, useOTPField] =
  createPartContext<OTPFieldContext>("OTPField.Root");

const styles = StyleSheet.create({
  /*
   * Lies over the slots and takes every touch, so pasting and codes from messages work as in any
   * text input. iOS ignores touches on a view that is fully transparent. The small text keeps the
   * caret after the last character wherever the finger lands.
   */
  input: {
    ...StyleSheet.absoluteFill,
    color: "transparent",
    fontSize: 1,
    opacity: 0.02,
  },
});

/** Holds the code. One text input covers the slots, which only show what it contains. */
const Root = ({
  "aria-label": label,
  autoFocus,
  children,
  defaultValue = "",
  disabled = false,
  inputMode,
  inputProps,
  invalid = false,
  length,
  mask = false,
  normalizeValue,
  onBlur,
  onFocus,
  onValueChange,
  onValueComplete,
  onValueInvalid,
  readOnly = false,
  validationType = "numeric",
  value: valueProp,
  ...props
}: OTPFieldRootProps) => {
  const field = useFieldControl();
  const [focused, setFocused] = React.useState(false);
  const options = { length, normalizeValue, validationType };

  const [stored, setValue] = useControlledState<
    string,
    OTPFieldChangeDetails["reason"]
  >({
    defaultValue,
    onChange: onValueChange,
    value: valueProp,
  });

  const { value } = normalizeOTP(stored, options);
  const characters = charactersOf(value);
  const isDisabled = disabled || field.state.disabled;

  const state = {
    complete: characters.length === length,
    disabled: isDisabled,
    invalid: invalid || field.state.invalid,
    focused,
    readOnly,
  };

  const change = (text: string) => {
    const next = normalizeOTP(text, options);

    if (next.rejected) {
      onValueInvalid?.(text);
    }

    if (next.value === value) {
      return;
    }

    const stood = setValue(
      next.value,
      next.value.length < value.length ? "input-clear" : "input-change"
    );

    if (stood && charactersOf(next.value).length === length) {
      onValueComplete?.(next.value);
    }
  };

  const context = { characters, length, mask, state };

  return (
    <Context.Provider value={context}>
      <Part
        as="view"
        props={{
          ...props,
          children: (
            <>
              {children}
              <TextField
                autoCapitalize="none"
                autoComplete="one-time-code"
                autoCorrect={false}
                autoFocus={autoFocus}
                caretHidden
                inputMode={
                  inputMode ??
                  (validationType === "numeric" ? "numeric" : "text")
                }
                // `readOnly={false}` would make a disabled input editable.
                readOnly={readOnly || undefined}
                secureTextEntry={mask}
                spellCheck={false}
                {...inputProps}
                {...(label === undefined ? null : { "aria-label": label })}
                disabled={isDisabled}
                invalid={state.invalid}
                onBlur={(event) => {
                  inputProps?.onBlur?.(event);
                  onBlur?.(event);
                  setFocused(false);
                }}
                onFocus={(event) => {
                  inputProps?.onFocus?.(event);
                  onFocus?.(event);
                  setFocused(true);
                }}
                onValueChange={change}
                style={[styles.input, inputProps?.style]}
                value={value}
              />
            </>
          ),
        }}
        state={state}
      />
    </Context.Provider>
  );
};

/** Hides a view from screen readers, which read the text input instead. */
const silent: ViewProps = {
  accessibilityElementsHidden: true,
  importantForAccessibility: "no-hide-descendants",
};

/** One slot of the code. It shows a character; typing goes to the field. */
const Input = ({ children, index, ...props }: OTPFieldInputProps) => {
  const field = useOTPField("OTPField.Input");
  const character = field.characters[index] ?? "";
  // Once the code is complete, the last slot stays marked: backspace changes that one.
  const next = Math.min(field.characters.length, field.length - 1);

  const state = {
    ...field.state,
    active: field.state.focused && index === next,
    character: field.mask && character !== "" ? "•" : character,
    filled: character !== "",
  };

  return (
    <Part
      as="view"
      own={silent}
      props={{
        ...props,
        children: isFunction(children) ? children(state) : children,
      }}
      state={state}
    />
  );
};

/** A one-time code, typed, pasted or filled in from a message. */
const OTPField = { Input, Root };

export { OTPField };

export type {
  OTPFieldChangeDetails,
  OTPFieldInputProps,
  OTPFieldInputState,
  OTPFieldRootProps,
  OTPFieldState,
  OTPValidationType,
};
