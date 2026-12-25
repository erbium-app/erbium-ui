import * as React from "react";
import {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

/**
 * What a shake follows: a count, or a fresh list of issues. `undefined` means none.
 */
type ShakeSignal = number | readonly unknown[] | undefined;

/**
 * An animated style that shakes each time `signal` changes to a value other than `undefined`, while
 * `enabled`. The value at mount never shakes. It respects reduced motion.
 */
const useShake = (signal: ShakeSignal, enabled = true) => {
  const offset = useSharedValue(0);
  const previous = React.useRef(signal);

  React.useEffect(() => {
    const changed = previous.current !== signal;
    previous.current = signal;

    if (changed && enabled && signal !== undefined) {
      offset.set(
        withSequence(
          withTiming(6, { duration: 80 }),
          withTiming(-6, { duration: 80 }),
          withTiming(4, { duration: 60 }),
          withTiming(0, { duration: 60 })
        )
      );
    }
  }, [enabled, offset, signal]);

  return useAnimatedStyle(() => ({
    transform: [{ translateX: offset.get() }],
  }));
};

export { useShake };

export type { ShakeSignal };
