import type * as React from "react";
import { View } from "react-native";
import type { ViewProps } from "react-native";

import { scoped } from "#components/text-scope";

interface BoxProps extends Omit<ViewProps, "className"> {
  className?: string | undefined;
  /** The size of icons inside, such as `size-4`. */
  iconClassName?: string | undefined;
  ref?: React.Ref<React.ComponentRef<typeof View>> | undefined;
}

/** A view whose text classes reach the text and icons inside it. Plain strings may be children. */
const Box = ({
  children,
  className = "",
  iconClassName,
  ...props
}: BoxProps) => (
  <View {...props} {...scoped(className, children, iconClassName)} />
);

export { Box };

export type { BoxProps };
