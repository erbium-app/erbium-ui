import * as React from "react";
import { ScrollView, View } from "react-native";
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewProps,
} from "react-native";

import { cn } from "#lib/utils";

interface Edges {
  end: boolean;
  start: boolean;
}

const fadeClassNames = {
  horizontal: {
    end: "inset-y-0 end-0 w-8 bg-linear-to-l rtl:bg-linear-to-r",
    start: "inset-y-0 start-0 w-8 bg-linear-to-r rtl:bg-linear-to-l",
  },
  vertical: {
    end: "inset-x-0 bottom-0 h-8 bg-linear-to-t",
    start: "inset-x-0 top-0 h-8 bg-linear-to-b",
  },
};

interface ScrollAreaProps extends Omit<
  ScrollViewProps,
  "className" | "contentContainerClassName" | "horizontal"
> {
  /** Styles the area. Give it a height to scroll within. */
  className?: string | undefined;
  contentClassName?: string | undefined;
  /** Fades each edge that hides content. @default true */
  fade?: boolean | undefined;
  /** The colour behind the area, which the edges fade to. @default "from-background" */
  fadeClassName?: string | undefined;
  /** @default "vertical" */
  orientation?: "horizontal" | "vertical" | undefined;
  ref?: React.Ref<React.ComponentRef<typeof ScrollView>> | undefined;
}

/** A pixel of rounding is not hidden content. */
const tolerance = 1;

/** A scroll view whose edges fade while they hide content. */
const ScrollArea = ({
  className,
  contentClassName,
  fade = true,
  fadeClassName = "from-background",
  onContentSizeChange,
  onLayout,
  onScroll,
  orientation = "vertical",
  ...props
}: ScrollAreaProps) => {
  const isHorizontal = orientation === "horizontal";
  const metrics = React.useRef({ content: 0, offset: 0, room: 0 });
  const [edges, setEdges] = React.useState<Edges>({ end: false, start: false });

  const measure = (change: Partial<typeof metrics.current>) => {
    metrics.current = { ...metrics.current, ...change };
    const { content, offset, room } = metrics.current;
    const start = offset > tolerance;
    const end = content - room - offset > tolerance;

    setEdges((current) =>
      current.start === start && current.end === end ? current : { end, start }
    );
  };

  return (
    <View className={cn("shrink overflow-hidden", className)}>
      <ScrollView
        scrollEventThrottle={16}
        {...props}
        contentContainerClassName={contentClassName}
        horizontal={isHorizontal}
        onContentSizeChange={(width, height) => {
          onContentSizeChange?.(width, height);
          measure({ content: isHorizontal ? width : height });
        }}
        onLayout={(event: LayoutChangeEvent) => {
          onLayout?.(event);
          const { height, width } = event.nativeEvent.layout;
          measure({ room: isHorizontal ? width : height });
        }}
        onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) => {
          onScroll?.(event);
          const { x, y } = event.nativeEvent.contentOffset;
          measure({ offset: isHorizontal ? x : y });
        }}
      />
      {fade
        ? (["start", "end"] as const).map((edge) =>
            edges[edge] ? (
              <View
                className={cn(
                  "pointer-events-none absolute to-transparent",
                  fadeClassNames[orientation][edge],
                  fadeClassName
                )}
                key={edge}
              />
            ) : null
          )
        : null}
    </View>
  );
};

export { ScrollArea };

export type { ScrollAreaProps };
