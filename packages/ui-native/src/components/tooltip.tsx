import { Tooltip as TooltipPrimitive } from "@erbium-ui/react-native/tooltip";
import type {
  TooltipPopupProps,
  TooltipPortalProps,
  TooltipPositionerProps,
} from "@erbium-ui/react-native/tooltip";
import Animated from "react-native-reanimated";

import { scoped } from "#components/text-scope";
import { motion } from "#lib/motion";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

const Tooltip = TooltipPrimitive.Root;
const TooltipTrigger = TooltipPrimitive.Trigger;

interface TooltipContentProps
  extends
    Styled<TooltipPopupProps>,
    Pick<TooltipPortalProps, "contexts">,
    Pick<
      TooltipPositionerProps,
      "align" | "alignOffset" | "side" | "sideOffset"
    > {}

const TooltipSurface = ({
  align = "center",
  alignOffset,
  children,
  className = "",
  contexts,
  side = "top",
  sideOffset = 4,
  ...props
}: TooltipContentProps) => (
  <TooltipPrimitive.Portal contexts={contexts}>
    <TooltipPrimitive.Positioner
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
    >
      <TooltipPrimitive.Popup
        render={
          <Animated.View entering={motion.popupIn} exiting={motion.popupOut} />
        }
        {...props}
        {...scoped(className, children)}
      />
    </TooltipPrimitive.Positioner>
  </TooltipPrimitive.Portal>
);

/** The name of an icon button. It shows on a long press, so never put anything else only here. */
const TooltipContent = ({ className, ...props }: TooltipContentProps) => (
  <TooltipSurface
    {...props}
    className={cn(
      "max-w-xs flex-row items-center gap-tight rounded-md bg-foreground px-3 py-1.5 text-metadata text-background",
      className
    )}
  />
);

/** A tooltip with room for a title and a line or two. */
const TooltipCard = ({
  className,
  sideOffset = 8,
  ...props
}: TooltipContentProps) => (
  <TooltipSurface
    sideOffset={sideOffset}
    {...props}
    className={cn(
      "w-64 rounded-lg surface-overlay p-panel-sm text-caption text-popover-foreground",
      className
    )}
  />
);

export { Tooltip, TooltipCard, TooltipContent, TooltipTrigger };

export type { TooltipContentProps };
