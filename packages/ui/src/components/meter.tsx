import { Meter as MeterPrimitive } from "@base-ui/react/meter";
import { createContext, use } from "react";
import type { ComponentProps } from "react";

import { skeletonBlock } from "#lib/skeleton-hints";
import { cn } from "#lib/utils";

type MeterVariant = "default" | "error" | "info" | "success" | "warning";

/** The filled part, in the color of the meter's variant. */
const fillClassName =
  "bg-primary group-data-[variant=error]/meter:bg-error group-data-[variant=info]/meter:bg-info group-data-[variant=success]/meter:bg-success group-data-[variant=warning]/meter:bg-warning";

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
      "h-full rounded-full transition-all motion-reduce:transition-none",
      fillClassName,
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

interface MeterProps extends MeterPrimitive.Root.Props {
  /** What the value means, such as `error` for a nearly full disk. It colors the filled part. */
  variant?: MeterVariant;
}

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
  variant = "default",
  ...props
}: MeterProps) => {
  const valid = validRange(min, max);
  const percent = valid ? percentOf(value, min, max) : 0;

  return (
    <MeterPrimitive.Root
      data-slot="meter"
      data-variant={variant}
      className={cn("group/meter flex w-full flex-wrap gap-related", className)}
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

type MeterSegmentsProps = Omit<ComponentProps<"div">, "children"> & {
  /** How many equal parts the range is split into. */
  count: number;
};

/**
 * The value as a row of equal parts, for a score with a few steps. A part fills as soon as the value
 * enters it. Use it in place of `MeterTrack`.
 */
const MeterSegments = ({ className, count, ...props }: MeterSegmentsProps) => {
  const percent = use(MeterPercent);

  if (percent === null) {
    throw new Error("MeterSegments must be used inside Meter.");
  }

  const filled = Array.from({ length: count }).filter(
    (_, index) => percent > (index / count) * 100
  ).length;

  return (
    <div
      data-slot="meter-segments"
      aria-hidden
      {...skeletonBlock}
      className={cn("flex h-track w-full gap-tight", className)}
      {...props}
    >
      {Array.from({ length: count }, (_, index) => (
        <span
          // oxlint-disable-next-line react-doctor/no-array-index-as-key -- A part is its position.
          key={index}
          data-slot="meter-segment"
          data-filled={index < filled ? "" : undefined}
          className={cn(
            "h-full flex-1 rounded-full transition-colors duration-ui motion-reduce:transition-none",
            index < filled ? fillClassName : "bg-muted"
          )}
        />
      ))}
    </div>
  );
};

interface MeterRingProps extends Omit<
  ComponentProps<"svg">,
  "children" | "strokeLinecap" | "strokeWidth"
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
      className={cn(
        "size-4 shrink-0 group-data-[variant=error]/meter:text-error group-data-[variant=info]/meter:text-info group-data-[variant=success]/meter:text-success group-data-[variant=warning]/meter:text-warning",
        className
      )}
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
        strokeLinecap={percent === 0 ? "butt" : "round"}
        className={cn(
          "origin-center -rotate-90 transition-[stroke-dashoffset] duration-ui ease-ui-out motion-reduce:transition-none",
          indicatorClassName
        )}
      />
    </svg>
  );
};

export {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterRing,
  MeterSegments,
  MeterTrack,
  MeterValue,
};

export type { MeterProps, MeterRingProps, MeterSegmentsProps, MeterVariant };
