import { Checkbox as CheckboxPrimitive } from "@erbium-ui/react-native/checkbox";
import type { CheckboxRootProps } from "@erbium-ui/react-native/checkbox";
import * as React from "react";
import Animated from "react-native-reanimated";

import { hitSlopFor } from "#lib/hit-slop";
import { motion } from "#lib/motion";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Icon } from "./icon";

interface CheckboxGroupValue {
  disabled: boolean;
  toggle: (name: string, checked: boolean) => void;
  value: readonly string[];
}

const CheckboxGroupContext = React.createContext<CheckboxGroupValue | null>(
  null
);

interface CheckboxProps extends Omit<Styled<CheckboxRootProps>, "children"> {
  /** The checkbox's name in its `CheckboxGroup`'s value. */
  value?: string | undefined;
}

const Checkbox = ({
  checked,
  className,
  disabled = false,
  indeterminate = false,
  onCheckedChange,
  value,
  ...props
}: CheckboxProps) => {
  const group = React.useContext(CheckboxGroupContext);
  const isGrouped = group !== null && value !== undefined;

  return (
    <CheckboxPrimitive.Root
      hitSlop={hitSlopFor(14, true)}
      {...props}
      checked={isGrouped ? group.value.includes(value) : checked}
      className={(state) =>
        cn(
          "size-choice shrink-0 items-center justify-center rounded-sm data-disabled:opacity-50",
          state.checked || state.indeterminate
            ? "surface-fill-selection"
            : "surface-control",
          className
        )
      }
      disabled={disabled || group?.disabled === true}
      indeterminate={indeterminate}
      onCheckedChange={(next, details) => {
        onCheckedChange?.(next, details);

        if (isGrouped && !details.isCanceled) {
          group.toggle(value, next);
        }
      }}
    >
      <CheckboxPrimitive.Indicator
        render={
          <Animated.View entering={motion.markIn} exiting={motion.markOut} />
        }
      >
        <Icon
          className="size-3 text-selection-foreground"
          name={indeterminate ? "minus" : "check"}
        />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
};

interface CheckboxGroupProps extends BoxProps {
  defaultValue?: readonly string[] | undefined;
  disabled?: boolean | undefined;
  onValueChange?: ((value: string[]) => void) | undefined;
  /** The `value` of each checkbox that is on. */
  value?: readonly string[] | undefined;
}

const none: readonly string[] = [];

/** Shares one list of values among its checkboxes. */
const CheckboxGroup = ({
  className,
  defaultValue = none,
  disabled = false,
  onValueChange,
  value: controlled,
  ...props
}: CheckboxGroupProps) => {
  const [own, setOwn] = React.useState(defaultValue);
  const value = controlled ?? own;

  const context = React.useMemo(
    () => ({
      toggle: (name: string, checked: boolean) => {
        const others = value.filter((item) => item !== name);
        const next = checked ? [...others, name] : others;

        if (controlled === undefined) {
          setOwn(next);
        }

        onValueChange?.(next);
      },
      disabled,
      value,
    }),
    [controlled, disabled, onValueChange, value]
  );

  return (
    <CheckboxGroupContext.Provider value={context}>
      <Box role="group" {...props} className={cn("gap-related", className)} />
    </CheckboxGroupContext.Provider>
  );
};

export { Checkbox, CheckboxGroup };

export type { CheckboxGroupProps, CheckboxProps };
