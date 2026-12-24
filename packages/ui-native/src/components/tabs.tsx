import { useDirection } from "@erbium-ui/react-native/direction";
import {
  Tabs as TabsPrimitive,
  useTabsIndicator,
} from "@erbium-ui/react-native/tabs";
import type {
  TabsListProps as TabsListPrimitiveProps,
  TabsPanelProps,
  TabsRootProps,
  TabsTabProps,
} from "@erbium-ui/react-native/tabs";
import * as React from "react";
import { Pressable } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { scoped } from "#components/text-scope";
import { hitSlopFor } from "#lib/hit-slop";
import { motion } from "#lib/motion";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

const Tabs = ({ className, ...props }: Styled<TabsRootProps>) => (
  <TabsPrimitive.Root {...props} className={cn("gap-related", className)} />
);

/** The pill under the open tab. It appears in place, then slides between tabs. */
const TabsIndicator = () => {
  const rect = useTabsIndicator();
  const direction = useDirection();
  // The primitive places the pill; this eases it over from where it was.
  const offset = useSharedValue(0);
  const width = useSharedValue(0);
  const previous = React.useRef<{ width: number; x: number } | null>(null);
  const x = rect?.x ?? 0;
  const target = rect?.width ?? 0;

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
  }, [direction, offset, target, width, x]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
    width: width.value,
  }));

  return (
    <TabsPrimitive.Indicator>
      <Animated.View
        className="h-full self-start rounded-md surface-control"
        style={style}
      />
    </TabsPrimitive.Indicator>
  );
};

const TabsList = ({
  children,
  className,
  ...props
}: Styled<TabsListPrimitiveProps>) => (
  <TabsPrimitive.List
    {...props}
    {...scoped(
      cn(
        "min-h-control flex-row items-center self-start rounded-lg surface-well p-0.75",
        className
      ),
      <>
        <TabsIndicator />
        {children}
      </>
    )}
  />
);

const TabsTrigger = ({
  children,
  className,
  ...props
}: Styled<TabsTabProps>) => (
  <TabsPrimitive.Tab
    hitSlop={hitSlopFor(28)}
    // The label's colour follows the state, so the row is built from it.
    render={(tab, { selected }) => (
      <Pressable
        {...tab}
        {...scoped(
          cn(
            "min-h-6.5 grow flex-row items-center justify-center gap-tight rounded-md px-control-inset text-control-sm text-muted-foreground data-disabled:opacity-50",
            selected && "text-foreground",
            className
          ),
          children,
          "size-control-icon"
        )}
      />
    )}
    {...props}
  />
);

const TabsContent = ({
  children,
  className,
  ...props
}: Styled<TabsPanelProps>) => (
  <TabsPrimitive.Panel
    {...props}
    {...scoped(cn("text-control", className), children)}
  />
);

export { Tabs, TabsContent, TabsList, TabsTrigger };
