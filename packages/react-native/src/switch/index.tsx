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

interface SwitchState extends StateValues {
  checked: boolean;
  disabled: boolean;
  invalid: boolean;
  readOnly: boolean;
}

type SwitchChangeDetails = ChangeDetails<"press">;

interface SwitchRootProps extends Omit<
  PressablePartProps<SwitchState>,
  "disabled"
> {
  checked?: boolean | undefined;
  /** @default false */
  defaultChecked?: boolean | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  /** @default false */
  invalid?: boolean | undefined;
  onCheckedChange?:
    | ((checked: boolean, details: SwitchChangeDetails) => void)
    | undefined;
  /** Shows the value and keeps it. @default false */
  readOnly?: boolean | undefined;
}

type SwitchThumbProps = ViewPartProps<SwitchState>;

const [Context, useSwitch] = createPartContext<SwitchState>("Switch.Root");

/** The track. It takes presses and holds whether the switch is on. */
const Root = ({
  checked: checkedProp,
  defaultChecked = false,
  disabled = false,
  invalid = false,
  onCheckedChange,
  readOnly = false,
  ...props
}: SwitchRootProps) => {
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
    () => ({ disabled: isDisabled, invalid: isInvalid, checked, readOnly }),
    [checked, isDisabled, isInvalid, readOnly]
  );

  return (
    <Context.Provider value={state}>
      <Part
        as="pressable"
        own={{
          ...field.props,
          "aria-checked": checked,
          disabled: isDisabled || readOnly,
          onPress: toggle,
          role: "switch",
        }}
        props={props}
        state={state}
      />
    </Context.Provider>
  );
};

/** The knob that moves along the track. */
const Thumb = (props: SwitchThumbProps) => (
  <Part as="view" props={props} state={useSwitch("Switch.Thumb")} />
);

/** Turns one setting on or off. */
const Switch = { Root, Thumb };

export { Switch };

export type {
  SwitchChangeDetails,
  SwitchRootProps,
  SwitchState,
  SwitchThumbProps,
};
