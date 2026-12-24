import { useFieldControl } from "@erbium-ui/react-native/field";
import { Input as InputPrimitive } from "@erbium-ui/react-native/input";
import type { InputProps as InputPrimitiveProps } from "@erbium-ui/react-native/input";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { View } from "react-native";

import { useJoinedClassName } from "#components/joined";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

const inputVariants = cva("w-full grow text-field text-foreground", {
  defaultVariants: { size: "default" },
  variants: {
    size: {
      default: "control-size",
      lg: "control-size-lg",
      sm: "control-size-sm",
    },
  },
});

interface InputProps
  extends
    Omit<Styled<InputPrimitiveProps>, "children">,
    VariantProps<typeof inputVariants> {
  /** Styles the text and the room around it. `className` styles the surface. */
  inputClassName?: string | undefined;
  /** The colour class of the placeholder, such as `accent-muted-foreground`. */
  placeholderTextColorClassName?: string | undefined;
}

/**
 * One line of text. It takes its name, hint and state from the `Field` around it.
 *
 * The surface is a view around the text input: on Android, a text input whose shadow changes, as
 * it does with the theme, loses its padding.
 */
const Input = ({
  className,
  disabled = false,
  inputClassName,
  invalid = false,
  size,
  ...props
}: InputProps) => {
  const { state } = useFieldControl();

  return (
    <View
      className={cn(
        "w-full rounded-lg surface-field data-disabled:opacity-50",
        useJoinedClassName(),
        className
      )}
      data-disabled={disabled || state.disabled}
      data-invalid={invalid || state.invalid}
    >
      <InputPrimitive
        cursorColorClassName="accent-foreground"
        placeholderTextColorClassName="accent-muted-foreground"
        selectionColorClassName="accent-selection"
        textAlignVertical="center"
        {...props}
        className={cn(inputVariants({ size }), inputClassName)}
        disabled={disabled}
        invalid={invalid}
      />
    </View>
  );
};

export { Input, inputVariants };

export type { InputProps };
