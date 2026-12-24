import { Part } from "#internal/part";
import type { PressablePartProps, StateValues } from "#internal/part";

interface ButtonState extends StateValues {
  disabled: boolean;
}

interface ButtonProps extends Omit<
  PressablePartProps<ButtonState>,
  "disabled"
> {
  /** @default false */
  disabled?: boolean | undefined;
  /**
   * Keeps a disabled button reachable for screen readers, so its name and state can still be read.
   * Use it for buttons that are busy. @default true
   */
  focusableWhenDisabled?: boolean | undefined;
}

/** Runs an action. */
const Button = ({
  disabled = false,
  focusableWhenDisabled = true,
  ...props
}: ButtonProps) => (
  <Part
    as="pressable"
    own={{
      accessible: focusableWhenDisabled || !disabled,
      role: "button",
      disabled,
    }}
    props={props}
    state={{ disabled }}
  />
);

export { Button };

export type { ButtonProps, ButtonState };
