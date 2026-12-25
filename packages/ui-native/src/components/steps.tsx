import * as React from "react";
import { View } from "react-native";

import { mapChildren } from "#lib/children";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Icon } from "./icon";
import { Text } from "./text";
import type { TextProps } from "./text";

type StepsOrientation = "horizontal" | "vertical";

type StepsStatus = "complete" | "current" | "upcoming";

const StepsOrientationContext =
  React.createContext<StepsOrientation>("vertical");

interface StepPlace {
  isLast: boolean;
  number: number;
  status: StepsStatus | undefined;
}

const StepContext = React.createContext<StepPlace>({
  isLast: true,
  number: 1,
  status: undefined,
});

const StepProvider = ({
  children,
  isLast,
  number,
  status,
}: React.PropsWithChildren<StepPlace>) => {
  const place = React.useMemo(
    () => ({ isLast, number, status }),
    [isLast, number, status]
  );

  return <StepContext.Provider value={place}>{children}</StepContext.Provider>;
};

interface StepsProps extends BoxProps {
  /** @default "vertical" */
  orientation?: StepsOrientation | undefined;
}

/** A sequence to follow, or how far along something is. Steps number themselves. */
const Steps = ({
  children,
  className,
  orientation = "vertical",
  ...props
}: StepsProps) => (
  <StepsOrientationContext.Provider value={orientation}>
    <Box
      role="list"
      {...props}
      className={cn(
        "w-full",
        orientation === "horizontal" && "flex-row items-start gap-related",
        className
      )}
    >
      {mapChildren(children, (step, index, count) => (
        <StepProvider
          isLast={index === count - 1}
          number={index + 1}
          status={undefined}
        >
          {step}
        </StepProvider>
      ))}
    </Box>
  </StepsOrientationContext.Provider>
);

/** The line to the next step. It is filled once its own step is complete. */
const StepsLine = ({ filled }: { filled: boolean }) => (
  <View
    aria-hidden
    className={cn(
      "rounded-full",
      filled ? "bg-foreground/50" : "bg-border",
      React.useContext(StepsOrientationContext) === "horizontal"
        ? "mt-3.25 h-0.5 min-w-4 flex-1"
        : "absolute inset-s-3.25 top-8 bottom-1 w-0.5"
    )}
    pointerEvents="none"
  />
);

interface StepsItemProps extends BoxProps {
  /** Where the step is. Leave it out for instructions, which have no progress to show. */
  status?: StepsStatus | undefined;
}

const StepsItem = ({
  children,
  className,
  status,
  ...props
}: StepsItemProps) => {
  const orientation = React.useContext(StepsOrientationContext);
  const { isLast, number } = React.useContext(StepContext);

  return (
    <StepProvider isLast={isLast} number={number} status={status}>
      <Box
        aria-current={status === "current" ? "step" : undefined}
        role="listitem"
        {...props}
        className={cn(
          "flex-row items-start",
          orientation === "vertical" ? "gap-group pb-6" : "gap-related",
          orientation === "horizontal" && !isLast && "flex-1",
          orientation === "vertical" && isLast && "pb-0",
          className
        )}
      >
        {children}
        {isLast ? null : <StepsLine filled={status === "complete"} />}
      </Box>
    </StepProvider>
  );
};

const markers = {
  complete: { className: "" },
  current: { className: "bg-primary text-primary-foreground" },
  upcoming: { className: "text-muted-foreground" },
};

/** The step's number, or a check once it is complete. Children replace both. */
const StepsMarker = ({ children, className, ...props }: BoxProps) => {
  const { number, status } = React.useContext(StepContext);

  const mark =
    status === "complete" ? (
      <Icon aria-label="Completed" name="check" />
    ) : (
      String(number)
    );

  return (
    <Box
      iconClassName="size-3.5"
      {...props}
      className={cn(
        "size-7 shrink-0 items-center justify-center rounded-full bg-muted text-control-sm text-foreground tabular-nums",
        status !== undefined && markers[status].className,
        className
      )}
    >
      {children ?? mark}
    </Box>
  );
};

const StepsContent = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      React.useContext(StepsOrientationContext) === "vertical"
        ? "flex-1"
        : "shrink",
      className
    )}
  />
);

const StepsTitle = ({ className, ...props }: TextProps) => (
  <Text
    {...props}
    className={cn(
      // Level with the marker: half of what its height has over the line's.
      "mt-1 text-control text-foreground",
      React.useContext(StepContext).status === "upcoming" &&
        "text-muted-foreground",
      className
    )}
  />
);

const StepsDescription = ({ className, ...props }: TextProps) => (
  <Text
    {...props}
    className={cn("text-caption text-muted-foreground", className)}
  />
);

export {
  Steps,
  StepsLine,
  StepsOrientationContext,
  StepsContent,
  StepsDescription,
  StepsItem,
  StepsMarker,
  StepsTitle,
};

export type { StepsItemProps, StepsOrientation, StepsProps, StepsStatus };
