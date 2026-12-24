import * as React from "react";
import { View } from "react-native";
import type { ViewProps } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { motion } from "#lib/motion";

interface RevealProps extends ViewProps {
  open: boolean;
}

/**
 * Opens and closes its content by height. The content stays mounted until it has closed, and at
 * rest the height is its own, so it may grow and shrink freely.
 */
const Reveal = ({ children, open, style, ...props }: RevealProps) => {
  const [isMounted, setIsMounted] = React.useState(open);
  const height = useSharedValue(0);
  const progress = useSharedValue(open ? 1 : 0);

  if (open && !isMounted) {
    setIsMounted(true);
  }

  React.useEffect(() => {
    progress.value = withTiming(open ? 1 : 0, motion.slide, (finished) => {
      "worklet";

      if (finished === true && !open) {
        scheduleOnRN(setIsMounted, false);
      }
    });
  }, [open, progress]);

  const animated = useAnimatedStyle(() =>
    progress.value === 1
      ? { height: "auto", overflow: "visible" }
      : { height: height.value * progress.value, overflow: "hidden" }
  );

  return isMounted ? (
    <Animated.View
      {...props}
      aria-hidden={!open}
      importantForAccessibility={open ? "auto" : "no-hide-descendants"}
      style={[style, { display: "flex" }, animated]}
    >
      <View
        className="shrink-0"
        onLayout={({ nativeEvent }) => {
          height.value = nativeEvent.layout.height;
        }}
      >
        {children}
      </View>
    </Animated.View>
  ) : null;
};

export { Reveal };
