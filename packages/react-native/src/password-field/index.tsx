import * as React from "react";
import type { GestureResponderEvent } from "react-native";

import { useFieldControl } from "#field/index";
import { Input as InputPrimitive } from "#input/index";
import type { InputProps } from "#input/index";
import type { ChangeDetails } from "#internal/change-details";
import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  StateValues,
  ViewPartProps,
} from "#internal/part";
import { useControlledState } from "#internal/use-controlled-state";

interface PasswordFieldState extends StateValues {
  disabled: boolean;
  invalid: boolean;
  /** Whether the password shows. */
  revealed: boolean;
}

type PasswordFieldChangeDetails = ChangeDetails<"toggle-press">;

interface PasswordFieldRootProps {
  children?: React.ReactNode;
  /** @default false */
  defaultRevealed?: boolean | undefined;
  /** Disables the input and the toggle. @default false */
  disabled?: boolean | undefined;
  onRevealedChange?:
    | ((revealed: boolean, details: PasswordFieldChangeDetails) => void)
    | undefined;
  /** Whether the password shows. */
  revealed?: boolean | undefined;
}

type PasswordFieldGroupProps = ViewPartProps<PasswordFieldState>;

type PasswordFieldInputProps = Omit<InputProps, "disabled" | "secureTextEntry">;

type PasswordFieldToggleProps = Omit<
  PressablePartProps<PasswordFieldState>,
  "disabled"
>;

type PasswordFieldToggleIndicatorProps = ViewPartProps<PasswordFieldState>;

interface PasswordFieldContext {
  state: PasswordFieldState;
  toggle: (event: GestureResponderEvent) => void;
}

const [Context, useContext] =
  createPartContext<PasswordFieldContext>("PasswordField.Root");

/** Holds whether the password shows. Renders no element. */
const Root = ({
  children,
  defaultRevealed = false,
  disabled = false,
  onRevealedChange,
  revealed: revealedProp,
}: PasswordFieldRootProps) => {
  const field = useFieldControl();
  const { invalid } = field.state;
  const isDisabled = disabled || field.state.disabled;

  const [revealed, setRevealed] = useControlledState<boolean, "toggle-press">({
    defaultValue: defaultRevealed,
    onChange: onRevealedChange,
    value: revealedProp,
  });

  const context = React.useMemo(
    () => ({
      state: { disabled: isDisabled, invalid, revealed },
      toggle: (event: GestureResponderEvent) => {
        setRevealed(!revealed, "toggle-press", event);
      },
    }),
    [invalid, isDisabled, revealed, setRevealed]
  );

  return <Context.Provider value={context}>{children}</Context.Provider>;
};

/** Frames the input and the toggle. */
const Group = (props: PasswordFieldGroupProps) => (
  <Part
    as="view"
    props={props}
    state={useContext("PasswordField.Group").state}
  />
);

/**
 * The props that make a text input the password's, for an input of your own. Autofill offers the
 * saved password; pass `autoComplete="new-password"` where people choose one.
 */
const usePasswordFieldInput = () => {
  const { disabled, revealed } = useContext("PasswordField.Input").state;

  return {
    autoCapitalize: "none",
    autoComplete: "current-password",
    autoCorrect: false,
    disabled,
    secureTextEntry: !revealed,
    spellCheck: false,
  } as const;
};

const Input = (props: PasswordFieldInputProps) => (
  <InputPrimitive {...usePasswordFieldInput()} {...props} />
);

/**
 * Shows or hides the password. Its name stays the same either way; the selected state says whether
 * the password shows.
 */
const Toggle = (props: PasswordFieldToggleProps) => {
  const { state, toggle } = useContext("PasswordField.Toggle");

  return (
    <Part
      as="pressable"
      own={{
        "aria-label": "Show password",
        // React Native has no pressed state for screen readers; both platforms read "selected".
        "aria-selected": state.revealed,
        disabled: state.disabled,
        onPress: toggle,
        role: "button",
      }}
      props={props}
      state={state}
    />
  );
};

/** The toggle's icon. Screen readers skip it. */
const ToggleIndicator = (props: PasswordFieldToggleIndicatorProps) => (
  <Part
    as="view"
    own={{ "aria-hidden": true, importantForAccessibility: "no" }}
    props={props}
    state={useContext("PasswordField.ToggleIndicator").state}
  />
);

/** A password with a button that shows it. */
const PasswordField = { Group, Input, Root, Toggle, ToggleIndicator };

export { PasswordField, usePasswordFieldInput };

export type {
  PasswordFieldChangeDetails,
  PasswordFieldGroupProps,
  PasswordFieldInputProps,
  PasswordFieldRootProps,
  PasswordFieldState,
  PasswordFieldToggleIndicatorProps,
  PasswordFieldToggleProps,
};
