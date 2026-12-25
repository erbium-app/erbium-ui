import * as React from "react";
import type { GestureResponderEvent } from "react-native";

import { useFieldControl } from "#field/index";
import type { ChangeDetails } from "#internal/change-details";
import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  ViewPartProps,
  StateValues,
} from "#internal/part";
import { useControlledState } from "#internal/use-controlled-state";

interface CheckboxState extends StateValues {
  checked: boolean;
  disabled: boolean;
  indeterminate: boolean;
  invalid: boolean;
  readOnly: boolean;
}

type CheckboxChangeDetails = ChangeDetails<"press">;

interface CheckboxRootProps extends Omit<
  PressablePartProps<CheckboxState>,
  "disabled"
> {
  checked?: boolean | undefined;
  /** @default false */
  defaultChecked?: boolean | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  /** Neither on nor off, for a parent of checkboxes that differ. @default false */
  indeterminate?: boolean | undefined;
  /** @default false */
  invalid?: boolean | undefined;
  onCheckedChange?:
    | ((checked: boolean, details: CheckboxChangeDetails) => void)
    | undefined;
  /** Shows the value and keeps it. @default false */
  readOnly?: boolean | undefined;
}

interface CheckboxIndicatorProps extends ViewPartProps<CheckboxState> {
  /** Keeps the mark mounted while the box is empty. @default false */
  keepMounted?: boolean | undefined;
}

const [Context, useCheckbox] =
  createPartContext<CheckboxState>("Checkbox.Root");

/** The box. It takes presses and holds whether it is checked. */
const Root = ({
  checked: checkedProp,
  defaultChecked = false,
  disabled = false,
  indeterminate = false,
  invalid = false,
  onCheckedChange,
  readOnly = false,
  ...props
}: CheckboxRootProps) => {
  const [checked, setChecked] = useControlledState<boolean, "press">({
    defaultValue: defaultChecked,
    onChange: onCheckedChange,
    value: checkedProp,
  });

  const toggle = (event?: GestureResponderEvent) => {
    if (!isDisabled && !readOnly) {
      setChecked(!checked, "press", event);
    }
  };

  const field = useFieldControl(toggle);
  const isDisabled = disabled || field.state.disabled;
  const isInvalid = invalid || field.state.invalid;

  const state = React.useMemo(
    () => ({
      checked: checked && !indeterminate,
      disabled: isDisabled,
      invalid: isInvalid,
      indeterminate,
      readOnly,
    }),
    [checked, indeterminate, isDisabled, isInvalid, readOnly]
  );

  return (
    <Context.Provider value={state}>
      <Part
        as="pressable"
        own={{
          ...field.props,
          "aria-checked": indeterminate ? "mixed" : checked,
          disabled: isDisabled || readOnly,
          onPress: toggle,
          role: "checkbox",
        }}
        props={props}
        state={state}
      />
    </Context.Provider>
  );
};

/** The mark inside the box. */
const Indicator = ({
  keepMounted = false,
  ...props
}: CheckboxIndicatorProps) => {
  const state = useCheckbox("Checkbox.Indicator");

  return state.checked || state.indeterminate || keepMounted ? (
    <Part as="view" props={props} state={state} />
  ) : null;
};

/** A box to tick. */
const Checkbox = { Indicator, Root };

export { Checkbox };

export type {
  CheckboxChangeDetails,
  CheckboxIndicatorProps,
  CheckboxRootProps,
  CheckboxState,
};
