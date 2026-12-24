import * as React from "react";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { motion } from "#lib/motion";
import { cn } from "#lib/utils";

interface SlidingPillProps {
  className?: string | undefined;
  /** Where the primitive has put the pill, or `null` before layout. */
  rect: { width: number; x: number } | null;
}

/**
 * The raised pill under an open tab or the active segment. It appears in place, then slides from
 * where it was. Place it inside the primitive's indicator, which sets its position and height.
 */
const SlidingPill = ({ className, rect }: SlidingPillProps) => {
  const x = rect?.x ?? 0;
  const target = rect?.width ?? 0;
  const offset = useSharedValue(0);
  // Its real width from the start: Android may not repaint a view that grows from nothing.
  const width = useSharedValue(target);
  const previous = React.useRef<{ width: number; x: number } | null>(null);

  React.useLayoutEffect(() => {
    const from = previous.current;

    if (target === 0) {
      return;
    }

    previous.current = { width: target, x };

    if (from === null) {
      width.value = target;

      return;
    }

    offset.value = from.x - x;
    width.value = from.width;
    offset.value = withTiming(0, motion.slide);
    width.value = withTiming(target, motion.slide);
  }, [offset, target, width, x]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
    width: width.value,
  }));

  return (
    <Animated.View
      className={cn("h-full self-start rounded-md surface-control", className)}
      style={style}
    />
  );
};

export { SlidingPill };
