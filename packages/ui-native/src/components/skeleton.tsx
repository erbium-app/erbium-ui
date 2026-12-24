import type * as React from "react";
import { View } from "react-native";
import type { ViewProps } from "react-native";

import { Pulse } from "#components/pulse";
import { cn } from "#lib/utils";

interface SkeletonProps extends Omit<ViewProps, "className"> {
  /** Sample content. While loading, the block takes its size. */
  children?: React.ReactNode;
  className?: string | undefined;
  /** Whether the block stands in for the children. @default true */
  loading?: boolean | undefined;
}

/**
 * Stands in for content that is not there yet. Give it a size, or wrap sample content for it to
 * measure. Screen readers skip it: say what is loading with `aria-busy` on what holds it.
 */
// oxlint-disable-next-line typescript/promise-function-async -- `children` may be a promise in React's types; nothing here waits for one.
const Skeleton = ({
  children,
  className,
  loading = true,
  ...props
}: SkeletonProps) =>
  loading ? (
    <Pulse
      accessibilityElementsHidden
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      {...props}
      className={cn(
        "overflow-hidden rounded-md bg-skeleton",
        children !== undefined && "self-start",
        className
      )}
    >
      {children === undefined ? null : (
        <View className="opacity-0">{children}</View>
      )}
    </Pulse>
  ) : (
    children
  );

export { Skeleton };

export type { SkeletonProps };
