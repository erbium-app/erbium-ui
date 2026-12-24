import * as React from "react";
import { Pressable, View } from "react-native";
import type { ColorValue, PressableProps, ViewProps } from "react-native";
import { withUniwind } from "uniwind";

import { TextClassContext, scoped } from "#components/text-scope";
import { splitChildren } from "#lib/children";
import { hitSlopFor } from "#lib/hit-slop";
import { toneClassNames } from "#lib/tones";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Button } from "./button";
import type { ButtonProps } from "./button";
import { Icon } from "./icon";
import { Text } from "./text";
import type { TextProps } from "./text";

const sizes = {
  default: {
    className: "min-h-control-sm text-control-sm",
    iconClassName: "size-3.5",
  },
  lg: {
    className: "min-h-control gap-related text-control-sm",
    iconClassName: "size-4",
  },
  sm: {
    className: "min-h-control-xs text-control-sm",
    iconClassName: "size-3.5",
  },
  xs: {
    className: "min-h-control-xs gap-joined px-1.5 text-metadata",
    iconClassName: "size-3",
  },
};

/* A chip is an object, so it has no status tones: state a status with a `Badge`. */
type ChipTone = Exclude<
  keyof typeof toneClassNames,
  "error" | "info" | "success" | "warning" | `ghost-${string}`
>;

type ChipVariant = ChipTone | "soft" | "subtle";

const ownVariants = {
  soft: { className: "bg-link/10 text-link" },
  subtle: { className: "surface-flat text-muted-foreground" },
};

const variantClassName = (variant: ChipVariant) =>
  variant === "soft" || variant === "subtle"
    ? ownVariants[variant].className
    : toneClassNames[variant];

interface ChipState {
  label: string | undefined;
  setLabel: (label: string | undefined) => void;
  size: keyof typeof sizes;
}

const ChipContext = React.createContext<ChipState | null>(null);

interface ChipProps extends BoxProps {
  size?: keyof typeof sizes | undefined;
  variant?: ChipVariant | undefined;
}

/** A small object in a line or a field: a person, a file, a filter. */
const Chip = ({
  children,
  className,
  size = "default",
  variant = "outline",
  ...props
}: ChipProps) => {
  const [label, setLabel] = React.useState<string>();

  const context = React.useMemo(
    () => ({ label, setLabel, size }),
    [label, size]
  );

  const hasRemove = splitChildren(children, ChipRemove).parts.length > 0;
  const hasTrigger = splitChildren(children, ChipTrigger).parts.length > 0;

  return (
    <ChipContext.Provider value={context}>
      <Box
        iconClassName={sizes[size].iconClassName}
        {...props}
        className={cn(
          "max-w-48 shrink flex-row items-center gap-tight self-start rounded-md px-2",
          variantClassName(variant),
          sizes[size].className,
          hasRemove && "pe-0.5",
          hasTrigger && "ps-0",
          hasTrigger && !hasRemove && "pe-0",
          className
        )}
      >
        {children}
      </Box>
    </ChipContext.Provider>
  );
};

/** The chip's main action, when it also has a remove button. */
const ChipTrigger = ({
  children,
  className,
  ...props
}: Styled<PressableProps>) => (
  <Pressable
    hitSlop={hitSlopFor(28)}
    role="button"
    {...props}
    {...scoped(
      cn(
        "shrink flex-row items-center gap-tight self-stretch rounded-md px-2 active:opacity-60",
        className
      ),
      children
    )}
  />
);

const ChipMedia = ({ className, ...props }: BoxProps) => {
  const size = React.useContext(ChipContext)?.size ?? "default";

  return (
    <Box
      {...props}
      className={cn(
        "shrink-0 items-center justify-center overflow-hidden rounded-sm",
        sizes[size].iconClassName,
        className
      )}
    />
  );
};

interface DotProps extends ViewProps {
  backgroundColor?: ColorValue;
  className?: string;
  /** Read from the text classes: a view has no `currentColor`. */
  colorClassName?: string;
}

const Dot = withUniwind(
  ({ backgroundColor, style, ...props }: DotProps) => (
    <View {...props} style={[{ backgroundColor }, style]} />
  ),
  {
    backgroundColor: {
      fromClassName: "colorClassName",
      styleProperty: "color",
    },
    style: { fromClassName: "className" },
  }
);

interface ChipIndicatorProps extends Omit<ViewProps, "className"> {
  className?: string | undefined;
}

/** A dot in the colour of the text. */
const ChipIndicator = ({ className, ...props }: ChipIndicatorProps) => {
  const text = React.useContext(TextClassContext);

  return (
    <Dot
      {...props}
      className={cn("size-1.5 shrink-0 rounded-full", className)}
      colorClassName={text}
    />
  );
};

interface ChipLabelProps extends Omit<TextProps, "children"> {
  children: string;
}

/** The chip's text, cut at the end when it does not fit. */
const ChipLabel = ({ children, className, ...props }: ChipLabelProps) => {
  const setLabel = React.useContext(ChipContext)?.setLabel;

  React.useLayoutEffect(() => {
    setLabel?.(children);

    return () => {
      setLabel?.(undefined);
    };
  }, [children, setLabel]);

  return (
    <Text numberOfLines={1} {...props} className={cn("shrink", className)}>
      {children}
    </Text>
  );
};

interface ChipRemoveProps extends ButtonProps {
  /** What the button does. Screen readers add the chip's label. @default "Remove" */
  label?: string | undefined;
}

const ChipRemove = ({
  children,
  className,
  label = "Remove",
  ...props
}: ChipRemoveProps) => {
  const chip = React.useContext(ChipContext);

  return (
    <Button
      aria-label={chip?.label === undefined ? label : `${label} ${chip.label}`}
      size="icon-xs"
      variant="ghost"
      {...props}
      className={cn("shrink-0 opacity-70", className)}
    >
      {children ?? <Icon name="x" />}
    </Button>
  );
};

export { Chip, ChipIndicator, ChipLabel, ChipMedia, ChipRemove, ChipTrigger };

export type { ChipLabelProps, ChipProps, ChipRemoveProps, ChipVariant };
