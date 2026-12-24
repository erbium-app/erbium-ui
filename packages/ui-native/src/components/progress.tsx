import { Progress as ProgressPrimitive } from "@erbium-ui/react-native/progress";
import type {
  ProgressIndicatorProps,
  ProgressLabelProps,
  ProgressRootProps,
  ProgressTrackProps,
  ProgressValueProps as ProgressValuePrimitiveProps,
} from "@erbium-ui/react-native/progress";

import { Pulse } from "#components/pulse";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

type ProgressProps = Styled<ProgressRootProps>;

/** How far along work is. Without a value it only says that work is under way. */
const Progress = ({ children, className, ...props }: ProgressProps) => (
  <ProgressPrimitive.Root
    {...props}
    className={cn(
      "w-full flex-row flex-wrap items-center gap-related",
      className
    )}
  >
    {children}
    <ProgressTrack>
      <ProgressIndicator />
    </ProgressTrack>
  </ProgressPrimitive.Root>
);

const ProgressTrack = ({ className, ...props }: Styled<ProgressTrackProps>) => (
  <ProgressPrimitive.Track
    {...props}
    className={cn(
      "h-track w-full flex-row items-center overflow-hidden rounded-full bg-muted",
      className
    )}
  />
);

const ProgressIndicator = ({
  className,
  ...props
}: Styled<ProgressIndicatorProps>) => (
  <ProgressPrimitive.Indicator
    render={(bar, { indeterminate }) => (
      <Pulse {...bar} active={indeterminate} />
    )}
    {...props}
    className={({ indeterminate }) =>
      cn("h-full rounded-full bg-primary", indeterminate && "w-1/3", className)
    }
  />
);

const ProgressLabel = ({ className, ...props }: Styled<ProgressLabelProps>) => (
  <ProgressPrimitive.Label
    {...props}
    className={cn("text-control text-foreground", className)}
  />
);

type ProgressValueProps = Omit<ProgressValuePrimitiveProps, "className"> & {
  className?: string | undefined;
};

const ProgressValue = ({ className, ...props }: ProgressValueProps) => (
  <ProgressPrimitive.Value
    {...props}
    className={cn(
      "ms-auto text-caption text-muted-foreground tabular-nums",
      className
    )}
  />
);

export {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
};

export type { ProgressProps, ProgressValueProps };
