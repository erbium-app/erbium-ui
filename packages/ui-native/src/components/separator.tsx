import { Separator as SeparatorPrimitive } from "@erbium-ui/react-native/separator";
import type { SeparatorProps as SeparatorPrimitiveProps } from "@erbium-ui/react-native/separator";
import { View } from "react-native";

import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";

type SeparatorProps = Styled<SeparatorPrimitiveProps>;

/* The web's carved line: a shadow line and a highlight beside it. */
const lines = {
  horizontal: (
    <>
      <View className="bg-divider-shadow h-px" />
      <View className="bg-divider-highlight h-px" />
    </>
  ),
  vertical: (
    <>
      <View className="bg-divider-shadow w-px" />
      <View className="bg-divider-highlight w-px" />
    </>
  ),
};

/** A line between groups. With children it is a label between two lines. */
const Separator = ({
  children,
  className,
  orientation = "horizontal",
  ...props
}: SeparatorProps) => {
  const isHorizontal = orientation === "horizontal";

  if (children === undefined || children === null || children === false) {
    return (
      <SeparatorPrimitive
        orientation={orientation}
        {...props}
        className={cn(
          "shrink-0 self-stretch",
          isHorizontal ? "h-0.5" : "w-0.5 flex-row",
          className
        )}
      >
        {lines[orientation]}
      </SeparatorPrimitive>
    );
  }

  return (
    <Box
      {...props}
      className={cn(
        "items-center gap-related self-stretch text-caption text-muted-foreground",
        isHorizontal ? "flex-row" : "flex-col",
        className
      )}
    >
      <Separator className="flex-1" orientation={orientation} />
      <Box>{children}</Box>
      <Separator className="flex-1" orientation={orientation} />
    </Box>
  );
};

export { Separator };

export type { SeparatorProps };
