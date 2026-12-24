import { NumberField as NumberFieldPrimitive } from "@erbium-ui/react-native/number-field";
import type {
  NumberFieldGroupProps as NumberFieldGroupPrimitiveProps,
  NumberFieldInputProps as NumberFieldInputPrimitiveProps,
  NumberFieldRootProps,
  NumberFieldStepProps as NumberFieldStepPrimitiveProps,
} from "@erbium-ui/react-native/number-field";
import * as React from "react";

import { scoped } from "#components/text-scope";
import { hitSlopFor } from "#lib/hit-slop";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Icon } from "./icon";

const sizes = {
  default: { button: "px-2", height: 32, input: "control-size" },
  lg: { button: "px-2", height: 36, input: "control-size-lg" },
  sm: { button: "px-1.5", height: 28, input: "control-size-sm" },
} as const;

type NumberFieldSize = keyof typeof sizes;

const SizeContext = React.createContext<NumberFieldSize>("default");

interface NumberFieldProps extends Styled<NumberFieldRootProps> {
  size?: NumberFieldSize | undefined;
}

/** A number, typed or changed in steps. Set `min={0}` for a keyboard with digits only. */
const NumberField = ({
  className,
  size = "default",
  ...props
}: NumberFieldProps) => (
  <SizeContext.Provider value={size}>
    <NumberFieldPrimitive.Root
      {...props}
      className={cn("w-full gap-related", className)}
    />
  </SizeContext.Provider>
);

type NumberFieldGroupProps = Styled<NumberFieldGroupPrimitiveProps>;

const NumberFieldGroup = ({ className, ...props }: NumberFieldGroupProps) => (
  <NumberFieldPrimitive.Group
    {...props}
    className={cn(
      "w-full flex-row items-stretch rounded-lg surface-field data-disabled:opacity-50",
      className
    )}
  />
);

type NumberFieldInputProps = Omit<
  Styled<NumberFieldInputPrimitiveProps>,
  "children"
>;

const NumberFieldInput = ({ className, ...props }: NumberFieldInputProps) => (
  <NumberFieldPrimitive.Input
    cursorColorClassName="accent-foreground"
    placeholderTextColorClassName="accent-muted-foreground"
    selectionColorClassName="accent-selection"
    textAlignVertical="center"
    {...props}
    className={cn(
      sizes[React.useContext(SizeContext)].input,
      "min-w-0 flex-1 text-center text-field text-foreground tabular-nums",
      className
    )}
  />
);

type NumberFieldStepProps = Styled<NumberFieldStepPrimitiveProps>;

const useStepProps = (
  className: string | undefined,
  children: React.ReactNode
) => {
  const { button, height } = sizes[React.useContext(SizeContext)];

  return {
    hitSlop: hitSlopFor(height),
    ...scoped(
      cn(
        "shrink-0 items-center justify-center rounded-lg surface-flat text-muted-foreground data-disabled:opacity-50",
        button,
        className
      ),
      children,
      "size-4"
    ),
  };
};

/** Lowers the number. Holding it keeps going. */
const NumberFieldDecrement = ({
  children,
  className,
  ...props
}: NumberFieldStepProps) => (
  <NumberFieldPrimitive.Decrement
    {...props}
    {...useStepProps(className, children ?? <Icon name="minus" />)}
  />
);

/** Raises the number. Holding it keeps going. */
const NumberFieldIncrement = ({
  children,
  className,
  ...props
}: NumberFieldStepProps) => (
  <NumberFieldPrimitive.Increment
    {...props}
    {...useStepProps(className, children ?? <Icon name="plus" />)}
  />
);

export {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
};

export type {
  NumberFieldGroupProps,
  NumberFieldInputProps,
  NumberFieldProps,
  NumberFieldStepProps,
};
