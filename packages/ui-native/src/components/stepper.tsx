import {
  Stepper as StepperPrimitive,
  useStepper,
  useStepperItem,
  useStepperSelector,
} from "@erbium-ui/react-native/stepper";
import type {
  StepperControlProps,
  StepperIndicatorProps,
  StepperItemProps as StepperItemPrimitiveProps,
  StepperItemState,
  StepperListProps as StepperListPrimitiveProps,
  StepperNextProps as StepperNextPrimitiveProps,
  StepperPanelProps as StepperPanelPrimitiveProps,
  StepperRootProps,
  StepperStep,
  StepperTextProps as StepperTextPrimitiveProps,
  StepperTriggerProps as StepperTriggerPrimitiveProps,
} from "@erbium-ui/react-native/stepper";
import * as React from "react";
import Animated, { LinearTransition } from "react-native-reanimated";

import { scoped, TextClassContext } from "#components/text-scope";
import { hitSlopFor } from "#lib/hit-slop";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Button } from "./button";
import type { ButtonProps } from "./button";
import { Icon } from "./icon";
import { Spinner } from "./spinner";
import { StepsLine, StepsMarker, StepsOrientationContext } from "./steps";
import { Text } from "./text";
import type { TextProps } from "./text";

/*
 * A flow of steps, drawn with the markers and lines of `Steps`. To only show a sequence, use
 * `Steps`.
 */

type StepperProps = Styled<StepperRootProps>;

const Stepper = ({
  children,
  className,
  orientation = "horizontal",
  ...props
}: StepperProps) => (
  <StepperPrimitive.Root
    {...props}
    {...scoped(cn("w-full gap-section", className), children)}
    orientation={orientation}
  />
);

const StepperList = ({
  className,
  ...props
}: Styled<StepperListPrimitiveProps>) => (
  <StepperPrimitive.List
    {...props}
    className={({ orientation }) =>
      cn(
        "w-full",
        orientation === "horizontal" && "flex-row items-start gap-related",
        className
      )
    }
  />
);

/** A step's title names its trigger, also while the title is out of sight. */
const NameContext = React.createContext<{
  name: string | undefined;
  setName: (name: string | undefined) => void;
} | null>(null);

type StepperItemProps = Styled<StepperItemPrimitiveProps>;

interface ItemContentProps {
  children: React.ReactNode;
}

/** The step's parts, and the line to the next one, which is full once the step is done. */
const ItemContent = ({ children }: ItemContentProps) => {
  const { orientation, resolution, value } = useStepperItem();
  const isLast = useStepperSelector((view) => view.flow.last === value);

  return (
    <StepsOrientationContext.Provider value={orientation}>
      {children}
      {isLast ? null : <StepsLine filled={resolution !== null} />}
    </StepsOrientationContext.Provider>
  );
};

const StepperItem = ({
  children,
  className,
  value,
  ...props
}: StepperItemProps) => {
  const [name, setName] = React.useState<string>();
  const names = React.useMemo(() => ({ name, setName }), [name]);
  const isLast = useStepperSelector((view) => view.flow.last === value);

  return (
    <NameContext.Provider value={names}>
      <StepperPrimitive.Item
        {...props}
        className={({ orientation }) =>
          cn(
            orientation === "horizontal"
              ? "flex-row items-start gap-related"
              : "w-full items-start pb-6",
            isLast && "pb-0",
            orientation === "horizontal" && !isLast && "flex-1",
            className
          )
        }
        value={value}
      >
        <ItemContent>{children}</ItemContent>
      </StepperPrimitive.Item>
    </NameContext.Provider>
  );
};

/** The step's marker and text as one button. */
const StepperTrigger = ({
  children,
  className,
  ...props
}: Styled<StepperTriggerPrimitiveProps>) => (
  <StepperPrimitive.Trigger
    aria-label={React.useContext(NameContext)?.name}
    hitSlop={hitSlopFor(28)}
    {...props}
    {...scoped(
      cn(
        "max-w-full shrink flex-row items-start gap-related rounded-lg active:opacity-60",
        className
      ),
      children
    )}
  />
);

/** What was done with the step, which it keeps when the user returns to it. */
const IndicatorContent = ({ item }: { item: StepperItemState }) => {
  if (item.pending) {
    return <Spinner accessible={false} size="xs" />;
  }

  if (item.invalid) {
    return <Icon name="triangle-alert" />;
  }

  if (item.resolution === null) {
    return <Text>{String(item.position)}</Text>;
  }

  return <Icon name={item.resolution === "complete" ? "check" : "minus"} />;
};

const markerClassName = ({ invalid, resolution, status }: StepperItemState) => {
  const isCurrent = status === "current";

  if (invalid) {
    return isCurrent
      ? "bg-fill-error text-error-foreground"
      : "bg-error-soft text-error-soft-foreground";
  }

  if (isCurrent) {
    return "bg-primary text-primary-foreground";
  }

  return resolution === null ? "text-muted-foreground" : undefined;
};

/** The step's mark: its fill says where the user is, its symbol what was done. */
const StepperIndicator = ({
  children,
  className,
  ...props
}: Styled<StepperIndicatorProps>) => {
  const item = useStepperItem();

  return (
    <StepperPrimitive.Indicator
      {...props}
      render={
        <StepsMarker className={cn(markerClassName(item), className)}>
          {children ?? <IndicatorContent item={item} />}
        </StepsMarker>
      }
    />
  );
};

/** Holds the title and description. A horizontal stepper shows only the current step's. */
const StepperText = ({ className, ...props }: BoxProps) => {
  const { orientation, status } = useStepperItem();

  return (
    <Box
      {...props}
      className={cn(
        "shrink",
        orientation === "horizontal" &&
          status !== "current" &&
          "absolute size-px overflow-hidden opacity-0",
        className
      )}
    />
  );
};

interface StepperTitleProps extends Omit<
  Styled<StepperTextPrimitiveProps>,
  "children"
> {
  children: string;
}

/** The step's name, which also names its trigger. */
const StepperTitle = ({ children, className, ...props }: StepperTitleProps) => {
  const setName = React.useContext(NameContext)?.setName;
  const inherited = React.useContext(TextClassContext);

  React.useLayoutEffect(() => {
    setName?.(children);

    return () => {
      setName?.(undefined);
    };
  }, [children, setName]);

  return (
    <StepperPrimitive.Title
      numberOfLines={1}
      {...props}
      className={({ invalid, status }) =>
        cn(
          inherited,
          // Level with the marker, as in `Steps`.
          "mt-1 text-control text-foreground",
          status === "upcoming" && "text-muted-foreground",
          invalid && "text-error",
          className
        )
      }
    >
      {children}
    </StepperPrimitive.Title>
  );
};

const StepperDescription = ({
  className,
  ...props
}: Styled<StepperTextPrimitiveProps>) => (
  <StepperPrimitive.Description
    {...props}
    className={cn("text-caption text-muted-foreground", className)}
  />
);

/** "Optional" beside an optional step's title. Screen readers hear it from the trigger. */
const StepperOptional = ({
  children = "Optional",
  className,
  ...props
}: TextProps) =>
  useStepperItem().optional ? (
    <Text
      aria-hidden
      {...props}
      className={cn("text-control-sm text-muted-foreground", className)}
    >
      {children}
    </Text>
  ) : null;

/** Content under a step of a vertical stepper, in line with its title. */
const StepperContent = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn("w-full ps-9", className)} />
);

const StepperPanel = ({
  children,
  className,
  ...props
}: Styled<StepperPanelPrimitiveProps>) => (
  <StepperPrimitive.Panel {...props} {...scoped(className ?? "", children)} />
);

const dotTransition = LinearTransition.duration(200);

const dotClassName = ({ resolution, status }: StepperItemState) => {
  if (status === "current") {
    return "w-5 bg-primary";
  }

  return resolution === null ? "w-2 bg-border" : "w-2 bg-foreground/50";
};

const Dot = () => (
  <Animated.View
    className={cn("h-2 rounded-full", dotClassName(useStepperItem()))}
    layout={dotTransition}
  />
);

const stepNumber = (_step: StepperStep, position: number) =>
  `Step ${String(position)}`;

interface StepperDotsProps extends Omit<
  Styled<StepperListPrimitiveProps>,
  "children"
> {
  /** What a screen reader calls each step. By default "Step 1", "Step 2". */
  label?: ((step: StepperStep, position: number) => string) | undefined;
}

/** The flow as a row of dots. The current one is a pill, and done ones are filled. */
const StepperDots = ({
  className,
  label = stepNumber,
  ...props
}: StepperDotsProps) => (
  <StepperPrimitive.List
    aria-label="Progress"
    {...props}
    className={({ orientation }) =>
      cn(
        "items-center self-center",
        orientation === "horizontal" && "flex-row",
        className
      )
    }
  >
    {useStepperSelector((view) => view.flow.enabled).map((step, index) => (
      <StepperPrimitive.Item key={step.id} value={step.id}>
        <StepperPrimitive.Trigger
          aria-label={label(step, index + 1)}
          className="p-1"
          hitSlop={hitSlopFor(16)}
        >
          <Dot />
        </StepperPrimitive.Trigger>
      </StepperPrimitive.Item>
    ))}
  </StepperPrimitive.List>
);

/** The row of Back, Skip and Next. */
const StepperActions = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      "w-full flex-row items-center justify-end gap-related",
      className
    )}
  />
);

type StepperButtonProps = Styled<StepperControlProps> &
  Pick<ButtonProps, "size" | "variant">;

/** Goes back. Out of sight on the first step, where it keeps its room. */
const StepperPrevious = ({
  children = "Back",
  className,
  size,
  variant = "outline",
  ...props
}: StepperButtonProps) => (
  <StepperPrimitive.Previous
    {...props}
    render={(own, { blocked }) => (
      <Button
        {...own}
        aria-hidden={blocked === "first"}
        className={cn("me-auto", blocked === "first" && "opacity-0", className)}
        size={size}
        variant={variant}
      >
        {children}
      </Button>
    )}
  />
);

/** Skips an optional step. Renders nothing on a required one. */
const StepperSkip = ({
  children = "Skip",
  className,
  size,
  variant = "ghost",
  ...props
}: StepperButtonProps) => (
  <StepperPrimitive.Skip
    {...props}
    render={(own) => (
      <Button {...own} className={className} size={size} variant={variant}>
        {children}
      </Button>
    )}
  />
);

interface StepperNextProps
  extends
    Styled<StepperNextPrimitiveProps>,
    Pick<ButtonProps, "size" | "variant"> {
  /** The label on the last step, where Next finishes. @default "Finish" */
  finishLabel?: React.ReactNode;
}

/** Next, or Finish on the last step. A spinner takes its label's place while a step is checked. */
const StepperNext = ({
  children = "Next",
  className,
  finishLabel = "Finish",
  size,
  variant,
  ...props
}: StepperNextProps) => (
  <StepperPrimitive.Next
    {...props}
    render={(own, { disabled, finishes, pending }) => (
      <Button
        {...own}
        className={className}
        disabled={disabled && !pending}
        size={size}
        state={pending ? "loading" : "idle"}
        variant={variant}
      >
        {finishes ? finishLabel : children}
      </Button>
    )}
  />
);

export {
  Stepper,
  StepperActions,
  StepperContent,
  StepperDescription,
  StepperDots,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperOptional,
  StepperPanel,
  StepperPrevious,
  StepperSkip,
  StepperText,
  StepperTitle,
  StepperTrigger,
  useStepper,
  useStepperItem,
};

export type { StepperDotsProps, StepperNextProps, StepperProps };
