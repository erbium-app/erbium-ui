import { Popover as PopoverPrimitive } from "@erbium-ui/react-native/popover";
import type {
  PopoverDescriptionProps as PopoverDescriptionPrimitiveProps,
  PopoverPopupProps,
  PopoverPortalProps,
  PopoverPositionerProps,
  PopoverTitleProps as PopoverTitlePrimitiveProps,
} from "@erbium-ui/react-native/popover";
import Animated from "react-native-reanimated";

import { scoped } from "#components/text-scope";
import { motion } from "#lib/motion";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";

const Popover = PopoverPrimitive.Root;
const PopoverTrigger = PopoverPrimitive.Trigger;
const PopoverClose = PopoverPrimitive.Close;

interface PopoverContentProps
  extends
    Styled<PopoverPopupProps>,
    Pick<PopoverPortalProps, "contexts">,
    Pick<
      PopoverPositionerProps,
      "align" | "alignOffset" | "side" | "sideOffset"
    > {}

/** A small panel beside what opened it. */
const PopoverContent = ({
  align = "center",
  alignOffset,
  children,
  className,
  contexts,
  side = "bottom",
  sideOffset = 4,
  ...props
}: PopoverContentProps) => (
  <PopoverPrimitive.Portal contexts={contexts}>
    <PopoverPrimitive.Positioner
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
    >
      <PopoverPrimitive.Popup
        render={
          <Animated.View entering={motion.popupIn} exiting={motion.popupOut} />
        }
        {...props}
        {...scoped(
          cn(
            "w-72 gap-related rounded-lg surface-overlay p-panel-sm text-caption text-popover-foreground",
            className
          ),
          children
        )}
      />
    </PopoverPrimitive.Positioner>
  </PopoverPrimitive.Portal>
);

const PopoverHeader = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn("gap-joined text-caption", className)} />
);

const PopoverTitle = ({
  className,
  ...props
}: Styled<PopoverTitlePrimitiveProps>) => (
  <PopoverPrimitive.Title
    {...props}
    className={cn("text-subtitle text-popover-foreground", className)}
  />
);

const PopoverDescription = ({
  className,
  ...props
}: Styled<PopoverDescriptionPrimitiveProps>) => (
  <PopoverPrimitive.Description
    {...props}
    className={cn("text-caption text-muted-foreground", className)}
  />
);

export {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
};

export type { PopoverContentProps };
