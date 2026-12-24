import * as React from "react";
import type { ViewProps } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

interface PulseProps extends ViewProps {
  /** @default true */
  active?: boolean | undefined;
}

/** Fades its content back and forth while something is under way. Still with reduced motion. */
const Pulse = ({ active = true, style, ...props }: PulseProps) => {
  const opacity = useSharedValue(1);

  React.useEffect(() => {
    if (!active) {
      return;
    }

    opacity.value = withRepeat(
      withTiming(0.5, { duration: 900, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );

    return () => {
      cancelAnimation(opacity);
      opacity.value = withTiming(1, { duration: 150 });
    };
  }, [active, opacity]);

  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return <Animated.View {...props} style={[style, animated]} />;
};

export { Pulse };
