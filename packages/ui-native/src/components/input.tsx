import { Input as InputPrimitive } from "@erbium-ui/react-native/input";
import type { InputProps as InputPrimitiveProps } from "@erbium-ui/react-native/input";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";

import { useJoinedClassName } from "#components/joined";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

const inputVariants = cva(
  "w-full rounded-lg surface-field text-field text-foreground data-disabled:opacity-50",
  {
    defaultVariants: { size: "default" },
    variants: {
      size: {
        default: "control-size",
        lg: "control-size-lg",
        sm: "control-size-sm",
      },
    },
  }
);

interface InputProps
  extends
    Omit<Styled<InputPrimitiveProps>, "children">,
    VariantProps<typeof inputVariants> {
  /** The colour class of the placeholder, such as `accent-muted-foreground`. */
  placeholderTextColorClassName?: string | undefined;
}

/** One line of text. It takes its name, hint and state from the `Field` around it. */
const Input = ({ className, size, ...props }: InputProps) => (
  <InputPrimitive
    cursorColorClassName="accent-foreground"
    placeholderTextColorClassName="accent-muted-foreground"
    selectionColorClassName="accent-selection"
    {...props}
    className={cn(inputVariants({ size }), useJoinedClassName(), className)}
  />
);

export { Input, inputVariants };

export type { InputProps };
