import * as React from "react";
import { StyleSheet, View } from "react-native";
import type { ViewProps } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { motion } from "#lib/motion";
import { cn } from "#lib/utils";

interface LayerProps {
  active: boolean;
  children: React.ReactNode;
}

/** One of the icons. The active one gives the stack its size; the others lie over its middle. */
const Layer = ({ active, children }: LayerProps) => {
  const shown = useSharedValue(active ? 1 : 0);

  React.useEffect(() => {
    shown.value = withTiming(active ? 1 : 0, motion.slide);
  }, [active, shown]);

  const style = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ scale: 0.5 + shown.value * 0.5 }],
  }));

  return (
    <Animated.View
      className="items-center justify-center"
      style={[active ? null : StyleSheet.absoluteFill, style]}
    >
      {children}
    </Animated.View>
  );
};

interface StatefulIconProps<TState extends string> extends Omit<
  ViewProps,
  "children" | "className"
> {
  className?: string | undefined;
  /** What to show for each state, such as an `Icon` or a `Spinner`. */
  icons: Readonly<Record<TState, React.ReactNode>>;
  /** The key of the icon to show. */
  state: TState;
}

/** Fades from one icon to another when `state` changes. Name the control around it. */
const StatefulIcon = <TState extends string>({
  className,
  icons,
  state,
  ...props
}: StatefulIconProps<TState>) => (
  <View
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    {...props}
    className={cn("shrink-0 items-center justify-center", className)}
  >
    {Object.entries<React.ReactNode>(icons).map(([name, icon]) => (
      <Layer active={name === state} key={name}>
        {icon}
      </Layer>
    ))}
  </View>
);

export { StatefulIcon };

export type { StatefulIconProps };
