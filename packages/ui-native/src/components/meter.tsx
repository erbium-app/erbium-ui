import { Meter as MeterPrimitive } from "@erbium-ui/react-native/meter";
import type {
  MeterIndicatorProps,
  MeterLabelProps,
  MeterRootProps,
  MeterTrackProps,
  MeterValueProps as MeterValuePrimitiveProps,
} from "@erbium-ui/react-native/meter";
import * as React from "react";
import { Circle, Svg } from "react-native-svg";
import { withUniwind } from "uniwind";

import { TextClassContext } from "#components/text-scope";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

const MeterPercentContext = React.createContext<number | null>(null);

const percentOf = (value: number, min: number, max: number) => {
  const percent = ((value - min) / (max - min)) * 100;

  return Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0;
};

type MeterProps = Styled<MeterRootProps>;

/** An amount within a known range, such as storage in use. For work under way use `Progress`. */
const Meter = ({
  children,
  className,
  max = 100,
  min = 0,
  value,
  ...props
}: MeterProps) => (
  <MeterPercentContext.Provider value={percentOf(value, min, max)}>
    <MeterPrimitive.Root
      {...props}
      className={cn(
        "w-full flex-row flex-wrap items-center gap-related",
        className
      )}
      max={max}
      min={min}
      value={value}
    >
      {children ?? (
        <MeterTrack>
          <MeterIndicator />
        </MeterTrack>
      )}
    </MeterPrimitive.Root>
  </MeterPercentContext.Provider>
);

const MeterTrack = ({ className, ...props }: Styled<MeterTrackProps>) => (
  <MeterPrimitive.Track
    {...props}
    className={cn(
      "h-track w-full flex-row items-center overflow-hidden rounded-full bg-muted",
      className
    )}
  />
);

const MeterIndicator = ({
  className,
  ...props
}: Styled<MeterIndicatorProps>) => (
  <MeterPrimitive.Indicator
    {...props}
    className={cn("h-full rounded-full bg-primary", className)}
  />
);

const MeterLabel = ({ className, ...props }: Styled<MeterLabelProps>) => (
  <MeterPrimitive.Label
    {...props}
    className={cn("text-control text-foreground", className)}
  />
);

type MeterValueProps = Omit<MeterValuePrimitiveProps, "className"> & {
  className?: string | undefined;
};

const MeterValue = ({ className, ...props }: MeterValueProps) => (
  <MeterPrimitive.Value
    {...props}
    className={cn(
      "ms-auto text-caption text-muted-foreground tabular-nums",
      className
    )}
  />
);

const StyledSvg = withUniwind(Svg, {
  color: { fromClassName: "className", styleProperty: "color" },
  height: { fromClassName: "className", styleProperty: "height" },
  width: { fromClassName: "className", styleProperty: "width" },
});

const ringRadius = 50;

interface MeterRingProps {
  /** Size and colour, such as `size-6 text-primary`. */
  className?: string | undefined;
  max?: number | undefined;
  min?: number | undefined;
  /** The ring's thickness, in percent of its diameter. @default 12.5 */
  thickness?: number | undefined;
  /** Needed outside a `Meter`. */
  value?: number | undefined;
}

/** The amount as a ring. */
const MeterRing = ({
  className,
  max = 100,
  min = 0,
  thickness = 12.5,
  value,
}: MeterRingProps) => {
  const inherited = React.useContext(MeterPercentContext);
  const text = React.useContext(TextClassContext);

  if (inherited === null && value === undefined) {
    throw new Error("MeterRing needs a parent Meter or a value.");
  }

  const percent = inherited ?? percentOf(value ?? min, min, max);
  const width = Math.min(50, Math.max(1, thickness));
  const radius = ringRadius - width / 2;
  const length = 2 * Math.PI * radius;

  const ring = {
    cx: ringRadius,
    cy: ringRadius,
    fill: "none",
    r: radius,
    stroke: "currentColor",
    strokeWidth: width,
  };

  return (
    <StyledSvg
      accessibilityElementsHidden
      className={cn("size-4 shrink-0", text, className)}
      importantForAccessibility="no-hide-descendants"
      viewBox="0 0 100 100"
    >
      <Circle {...ring} opacity={0.2} />
      <Circle
        {...ring}
        strokeDasharray={[length, length]}
        strokeDashoffset={length * (1 - percent / 100)}
        strokeLinecap={percent === 0 ? "butt" : "round"}
        transform="rotate(-90 50 50)"
      />
    </StyledSvg>
  );
};

export { Meter, MeterIndicator, MeterLabel, MeterRing, MeterTrack, MeterValue };

export type { MeterProps, MeterRingProps, MeterValueProps };
