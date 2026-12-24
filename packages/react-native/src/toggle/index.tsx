import type { GestureResponderEvent } from "react-native";

import type { ChangeDetails } from "#internal/change-details";
import { Part } from "#internal/part";
import type { PressablePartProps, StateValues } from "#internal/part";
import { useControlledState } from "#internal/use-controlled-state";
import { useToggleGroup } from "#toggle-group/index";

interface ToggleState extends StateValues {
  disabled: boolean;
  pressed: boolean;
}

type ToggleChangeDetails = ChangeDetails<"press">;

interface ToggleProps extends Omit<
  PressablePartProps<ToggleState>,
  "disabled"
> {
  /** @default false */
  defaultPressed?: boolean | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  onPressedChange?:
    | ((pressed: boolean, details: ToggleChangeDetails) => void)
    | undefined;
  /** Whether it is on. Inside a `ToggleGroup` the group decides. */
  pressed?: boolean | undefined;
  /** Names the toggle in its group's value. */
  value?: string | undefined;
}

/** A button that stays on until it is pressed again. */
const Toggle = ({
  defaultPressed = false,
  disabled = false,
  onPressedChange,
  pressed: pressedProp,
  value,
  ...props
}: ToggleProps) => {
  const group = useToggleGroup();
  const grouped = group !== null && value !== undefined;

  const [pressed, setPressed] = useControlledState<boolean, "press">({
    defaultValue: defaultPressed,
    onChange: onPressedChange,
    value: grouped ? group.value.includes(value) : pressedProp,
  });

  const isDisabled = disabled || (group?.disabled ?? false);

  return (
    <Part
      as="pressable"
      own={{
        // React Native has no pressed state for screen readers; both platforms read "selected".
        "aria-selected": pressed,
        disabled: isDisabled,
        onPress: (event: GestureResponderEvent) => {
          if (setPressed(!pressed, "press", event) && grouped) {
            group.toggle(value, event);
          }
        },
        role: "button",
      }}
      props={props}
      state={{ disabled: isDisabled, pressed }}
    />
  );
};

export { Toggle };

export type { ToggleChangeDetails, ToggleProps, ToggleState };
