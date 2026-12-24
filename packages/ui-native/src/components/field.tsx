import {
  Field as FieldPrimitive,
  useFieldControl,
} from "@erbium-ui/react-native/field";
import type {
  FieldDescriptionProps as FieldDescriptionPrimitiveProps,
  FieldErrorProps as FieldErrorPrimitiveProps,
  FieldLabelProps as FieldLabelPrimitiveProps,
  FieldRootProps,
} from "@erbium-ui/react-native/field";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";
import Animated from "react-native-reanimated";

import { scoped } from "#components/text-scope";
import { motion } from "#lib/motion";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Separator } from "./separator";
import { Text } from "./text";
import type { TextProps } from "./text";

const fieldVariants = cva("w-full gap-related", {
  defaultVariants: { orientation: "vertical", variant: "default" },
  variants: {
    orientation: {
      horizontal: "flex-row items-start",
      vertical: "flex-col",
    },
    variant: {
      card: "rounded-lg surface-frame p-panel-sm",
      default: "",
    },
  },
});

interface FieldState {
  invalid: boolean;
  required: boolean;
}

const FieldStateContext = React.createContext<FieldState>({
  invalid: false,
  required: false,
});

type FieldProps = Styled<FieldRootProps> & VariantProps<typeof fieldVariants>;

/** A control with its label, description and error. */
const Field = ({
  children,
  className,
  invalid = false,
  orientation,
  required = false,
  variant,
  ...props
}: FieldProps) => {
  const state = React.useMemo(
    () => ({ invalid, required }),
    [invalid, required]
  );

  return (
    <FieldStateContext.Provider value={state}>
      <FieldPrimitive.Root
        {...props}
        invalid={invalid}
        required={required}
        {...scoped(
          cn(fieldVariants({ orientation, variant }), className),
          children
        )}
      />
    </FieldStateContext.Provider>
  );
};

/** One control among several that share a field, such as a checkbox in a group, with its own label. */
const FieldItem = ({
  disabled = false,
  ...props
}: Omit<FieldProps, "required">) => {
  const { state } = useFieldControl();

  return <Field {...props} disabled={disabled || state.disabled} />;
};

/** The asterisk of a required field. The control announces it in words. */
const RequiredMark = () => (
  <Text aria-hidden className="text-error">
    *
  </Text>
);

type FieldLabelProps = Styled<FieldLabelPrimitiveProps>;

const FieldLabel = ({ className, ...props }: FieldLabelProps) => {
  const { required } = React.useContext(FieldStateContext);

  const label = (
    <FieldPrimitive.Label
      {...props}
      className={cn(
        "shrink text-control text-foreground data-disabled:opacity-50",
        className
      )}
    />
  );

  return required ? (
    <Box className="flex-row gap-joined">
      {label}
      <RequiredMark />
    </Box>
  ) : (
    label
  );
};

type FieldDescriptionProps = Styled<FieldDescriptionPrimitiveProps>;

/** Help for the control. The error takes its place while the field is invalid. */
const FieldDescription = ({ className, ...props }: FieldDescriptionProps) =>
  React.useContext(FieldStateContext).invalid ? null : (
    <FieldPrimitive.Description
      {...props}
      className={cn("text-caption text-muted-foreground", className)}
    />
  );

type FieldErrorProps = Styled<FieldErrorPrimitiveProps> & {
  /** Messages from a form library. The error shows while there is at least one. */
  errors?: readonly string[] | undefined;
};

const FieldError = ({
  children,
  className,
  errors,
  match,
  ...props
}: FieldErrorProps) => {
  const messages = [...new Set(errors?.filter((message) => message !== ""))];

  return (
    <FieldPrimitive.Error
      match={errors === undefined ? match : messages.length > 0}
      render={<Animated.Text entering={motion.revealIn} />}
      {...props}
      className={cn("text-caption text-error", className)}
    >
      {errors === undefined ? children : messages.join("\n")}
    </FieldPrimitive.Error>
  );
};

/** Stacks fields. */
const FieldGroup = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn("w-full gap-group", className)} />
);

/** Fields that belong together, under one legend. */
const FieldSet = ({ className, ...props }: BoxProps) => (
  <Box role="group" {...props} className={cn("gap-group", className)} />
);

interface FieldLegendProps extends TextProps {
  variant?: "legend" | "label" | undefined;
}

const FieldLegend = ({
  className,
  variant = "legend",
  ...props
}: FieldLegendProps) => (
  <Text
    role="heading"
    {...props}
    className={cn(
      variant === "legend" ? "font-sans-medium text-body" : "text-control",
      className
    )}
  />
);

/** The label and description beside a horizontal field's control. */
const FieldContent = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn("shrink grow gap-joined", className)} />
);

const FieldSeparator = ({ className, ...props }: BoxProps) => (
  <Separator {...props} className={cn("my-1", className)} />
);

export {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldItem,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
};

export type {
  FieldDescriptionProps,
  FieldErrorProps,
  FieldLabelProps,
  FieldLegendProps,
  FieldProps,
};
