import * as React from "react";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { motion } from "#lib/motion";

import { Icon } from "./icon";

interface RotatingChevronProps {
  className?: string | undefined;
  open: boolean;
}

/** Points down, and up while open. */
const RotatingChevron = ({ className, open }: RotatingChevronProps) => {
  const turn = useSharedValue(open ? 1 : 0);

  React.useEffect(() => {
    turn.value = withTiming(open ? 1 : 0, motion.slide);
  }, [open, turn]);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.value * 180}deg` }],
  }));

  return (
    <Animated.View style={style}>
      <Icon className={className} name="chevron-down" />
    </Animated.View>
  );
};

export { RotatingChevron };
