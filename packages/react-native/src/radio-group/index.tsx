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

interface RadioGroupState extends StateValues {
  disabled: boolean;
  invalid: boolean;
  readOnly: boolean;
}

interface RadioState extends RadioGroupState {
  checked: boolean;
}

type RadioGroupChangeDetails = ChangeDetails<"item-press">;

interface RadioGroupProps extends ViewPartProps<RadioGroupState> {
  defaultValue?: string | null | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  /** @default false */
  invalid?: boolean | undefined;
  onValueChange?:
    | ((value: string, details: RadioGroupChangeDetails) => void)
    | undefined;
  /** Shows the value and keeps it. @default false */
  readOnly?: boolean | undefined;
  /** The checked radio's value, or `null` for none. */
  value?: string | null | undefined;
}

interface RadioRootProps extends Omit<
  PressablePartProps<RadioState>,
  "disabled"
> {
  /** @default false */
  disabled?: boolean | undefined;
  value: string;
}

interface RadioIndicatorProps extends ViewPartProps<RadioState> {
  /** Keeps the dot mounted while the radio is not checked. @default false */
  keepMounted?: boolean | undefined;
}

interface GroupContext {
  select: (value: string, event: GestureResponderEvent) => void;
  state: RadioGroupState;
  value: string | null;
}

const [Context, useGroup] = createPartContext<GroupContext>("RadioGroup");
const [RadioContext, useRadio] = createPartContext<RadioState>("Radio.Root");

/** Holds which of its radios is checked. */
const RadioGroup = ({
  defaultValue = null,
  disabled = false,
  invalid = false,
  onValueChange,
  readOnly = false,
  value: valueProp,
  ...props
}: RadioGroupProps) => {
  const field = useFieldControl();
  const isDisabled = disabled || field.state.disabled;
  const isInvalid = invalid || field.state.invalid;

  const [value, setValue] = useControlledState<string | null, "item-press">({
    defaultValue,
    onChange: (next, details) => {
      if (next !== null) {
        onValueChange?.(next, details);
      }
    },
    value: valueProp,
  });

  const context = React.useMemo(
    () => ({
      select: (next: string, event: GestureResponderEvent) => {
        setValue(next, "item-press", event);
      },
      state: { disabled: isDisabled, invalid: isInvalid, readOnly },
      value,
    }),
    [isDisabled, isInvalid, readOnly, setValue, value]
  );

  return (
    <Context.Provider value={context}>
      <Part
        as="view"
        own={{ ...field.props, role: "radiogroup" }}
        props={props}
        state={context.state}
      />
    </Context.Provider>
  );
};

const RadioRoot = ({ disabled = false, value, ...props }: RadioRootProps) => {
  const group = useGroup("Radio.Root");
  const { invalid, readOnly } = group.state;
  const isDisabled = disabled || group.state.disabled;
  const checked = group.value === value;

  const state = React.useMemo(
    () => ({ disabled: isDisabled, checked, invalid, readOnly }),
    [checked, invalid, isDisabled, readOnly]
  );

  return (
    <RadioContext.Provider value={state}>
      <Part
        as="pressable"
        own={{
          "aria-checked": checked,
          disabled: isDisabled || readOnly,
          onPress: (event: GestureResponderEvent) => {
            group.select(value, event);
          },
          role: "radio",
        }}
        props={props}
        state={state}
      />
    </RadioContext.Provider>
  );
};

const RadioIndicator = ({
  keepMounted = false,
  ...props
}: RadioIndicatorProps) => {
  const state = useRadio("Radio.Indicator");

  return state.checked || keepMounted ? (
    <Part as="view" props={props} state={state} />
  ) : null;
};

/** One option of a `RadioGroup`. */
const Radio = { Indicator: RadioIndicator, Root: RadioRoot };

export { Radio, RadioGroup };

export type {
  RadioGroupChangeDetails,
  RadioGroupProps,
  RadioGroupState,
  RadioIndicatorProps,
  RadioRootProps,
  RadioState,
};
