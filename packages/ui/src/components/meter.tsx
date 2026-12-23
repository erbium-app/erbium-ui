import { Meter as MeterPrimitive } from "@base-ui/react/meter";
import { createContext, use } from "react";
import type { ComponentProps } from "react";

import { skeletonBlock } from "#lib/skeleton-hints";
import { cn } from "#lib/utils";

const MeterTrack = ({ className, ...props }: MeterPrimitive.Track.Props) => (
  <MeterPrimitive.Track
    data-slot="meter-track"
    {...skeletonBlock}
    className={cn(
      "relative flex h-track w-full items-center overflow-x-hidden rounded-full bg-muted",
      className
    )}
    {...props}
  />
);

const MeterIndicator = ({
  className,
  ...props
}: MeterPrimitive.Indicator.Props) => (
  <MeterPrimitive.Indicator
    data-slot="meter-indicator"
    className={cn(
      "h-full bg-primary transition-all motion-reduce:transition-none",
      className
    )}
    {...props}
  />
);

const MeterPercent = createContext<number | null>(null);

const validRange = (min: number, max: number) =>
  Number.isFinite(min) && Number.isFinite(max) && max > min;

const percentOf = (value: number, min: number, max: number) => {
  const percent = ((value - min) / (max - min)) * 100;

  return Number.isNaN(percent) ? 0 : Math.min(100, Math.max(0, percent));
};

/**
 * A scalar value within a known range, such as disk usage or a score. For work
 * that is moving toward completion use `Progress` instead.
 */
const Meter = ({
  className,
  children,
  value,
  min = 0,
  max = 100,
  ...props
}: MeterPrimitive.Root.Props) => {
  const valid = validRange(min, max);
  const percent = valid ? percentOf(value, min, max) : 0;

  return (
    <MeterPrimitive.Root
      data-slot="meter"
      className={cn("flex w-full flex-wrap gap-related", className)}
      min={valid ? min : 0}
      max={valid ? max : 100}
      value={valid ? value : 0}
      {...props}
    >
      <MeterPercent value={percent}>
        {children ?? (
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        )}
      </MeterPercent>
    </MeterPrimitive.Root>
  );
};

const MeterLabel = ({ className, ...props }: MeterPrimitive.Label.Props) => (
  <MeterPrimitive.Label
    data-slot="meter-label"
    className={cn("text-control", className)}
    {...props}
  />
);

const MeterValue = ({ className, ...props }: MeterPrimitive.Value.Props) => (
  <MeterPrimitive.Value
    data-slot="meter-value"
    className={cn(
      "ms-auto text-caption text-muted-foreground tabular-nums",
      className
    )}
    {...props}
  />
);

interface MeterRingProps extends Omit<
  ComponentProps<"svg">,
  "children" | "strokeWidth"
> {
  /** Outside a Meter, provide the measurement and its bounds directly. */
  value?: number;
  min?: number;
  max?: number;
  /** Override the shared track thickness with a percentage of the ring diameter. */
  thickness?: number;
  trackClassName?: string;
  indicatorClassName?: string;
}

const MeterRing = ({
  value,
  min = 0,
  max = 100,
  thickness,
  strokeLinecap = "butt",
  className,
  trackClassName,
  indicatorClassName,
  ...props
}: MeterRingProps) => {
  const inherited = use(MeterPercent);

  if (inherited === null && value === undefined) {
    throw new Error("MeterRing needs a parent Meter or a value.");
  }

  const percent =
    inherited ?? (validRange(min, max) ? percentOf(value ?? 0, min, max) : 0);

  // Without a viewBox, rem lengths stay aligned with the linear track at any diameter.
  const width =
    thickness !== undefined && Number.isFinite(thickness)
      ? `${Math.min(50, Math.max(1, thickness))}%`
      : "var(--track-thickness)";

  const radius = `calc((100% - ${width}) / 2)`;

  return (
    <svg
      stroke="currentColor"
      {...props}
      aria-hidden
      focusable="false"
      data-slot="meter-ring"
      fill="none"
      strokeWidth={width}
      className={cn("size-4 shrink-0", className)}
    >
      <circle
        data-slot="meter-ring-track"
        cx="50%"
        cy="50%"
        r={radius}
        className={cn("opacity-20", trackClassName)}
      />
      <circle
        data-slot="meter-ring-indicator"
        cx="50%"
        cy="50%"
        r={radius}
        pathLength={100}
        strokeDasharray={100}
        strokeDashoffset={100 - percent}
        strokeLinecap={percent === 0 ? "butt" : strokeLinecap}
        className={cn(
          "origin-center -rotate-90 transition-[stroke-dashoffset] duration-ui ease-ui-out motion-reduce:transition-none",
          indicatorClassName
        )}
      />
    </svg>
  );
};

export type { MeterRingProps };

export { MeterRing, Meter, MeterTrack, MeterIndicator, MeterLabel, MeterValue };
