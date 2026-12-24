import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";
import type { ColorValue } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Stop,
  Svg,
} from "react-native-svg";
import { withUniwind } from "uniwind";

import { TextClassContext } from "#components/text-scope";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";

interface SpinnerMarkProps {
  className?: string;
  /** Read from the text classes. A gradient stop does not know `currentColor`. */
  color?: ColorValue;
}

const SpinnerMark = ({ color }: SpinnerMarkProps) => {
  const id = React.useId();

  return (
    <Svg fill="none" height="100%" viewBox="0 0 18 18" width="100%">
      <Path
        d="M9 16.25C13 16.25 16.25 13 16.25 9C16.25 5 13 1.75 9 1.75"
        stroke={`url(#${id}-leading)`}
        strokeWidth="1.5"
      />
      <Path
        d="M9 16.25C5 16.25 1.75 13 1.75 9C1.75 5 5 1.75 9 1.75"
        stroke={`url(#${id}-trailing)`}
        strokeWidth="1.5"
      />
      <Circle cx="9" cy="16.25" fill={color} r="0.75" />
      <Defs>
        <LinearGradient
          gradientUnits="userSpaceOnUse"
          id={`${id}-leading`}
          x1="9"
          x2="9"
          y1="2.5"
          y2="16.25"
        >
          <Stop offset="0" stopColor={color} stopOpacity="0.5" />
          <Stop offset="1" stopColor={color} />
        </LinearGradient>
        <LinearGradient
          gradientUnits="userSpaceOnUse"
          id={`${id}-trailing`}
          x1="9"
          x2="9"
          y1="2.5"
          y2="16.25"
        >
          <Stop offset="0" stopColor={color} stopOpacity="0.5" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </LinearGradient>
      </Defs>
    </Svg>
  );
};

const StyledMark = withUniwind(SpinnerMark, {
  color: { fromClassName: "className", styleProperty: "color" },
});

const spinnerVariants = cva("shrink-0", {
  defaultVariants: { size: "default" },
  variants: {
    size: {
      default: "size-control-icon-lg",
      lg: "size-5",
      sm: "size-control-icon",
      xl: "size-6",
      xs: "size-control-icon-sm",
    },
  },
});

interface SpinnerProps
  extends Omit<BoxProps, "children">, VariantProps<typeof spinnerVariants> {}

/** Shows that something is under way. It keeps turning, slowly, with reduced motion. */
const Spinner = ({ className, size, ...props }: SpinnerProps) => {
  const turn = useSharedValue(0);

  React.useEffect(() => {
    turn.value = withRepeat(
      withTiming(360, {
        duration: 900,
        easing: Easing.linear,
        // A still spinner looks like a stalled app.
        reduceMotion: ReduceMotion.Never,
      }),
      -1,
      false,
      undefined,
      ReduceMotion.Never
    );
  }, [turn]);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.value}deg` }],
  }));

  return (
    <Box
      accessible
      aria-label="Loading"
      role="progressbar"
      {...props}
      className={cn(spinnerVariants({ size }), className)}
    >
      <Animated.View style={[{ flex: 1 }, style]}>
        <StyledMark className={React.useContext(TextClassContext)} />
      </Animated.View>
    </Box>
  );
};

export { Spinner };

export type { SpinnerProps };
