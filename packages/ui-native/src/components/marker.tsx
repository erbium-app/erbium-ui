import * as React from "react";

import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Separator } from "./separator";

type MarkerVariant = "border" | "default" | "separator";

const MarkerContext = React.createContext<MarkerVariant>("default");

interface MarkerProps extends BoxProps {
  variant?: MarkerVariant | undefined;
}

/** A quiet note between messages, such as a date or "Alex joined". */
const Marker = ({
  children,
  className,
  variant = "default",
  ...props
}: MarkerProps) => {
  const row = (
    <Box
      {...props}
      className={cn(
        "min-h-4 w-full flex-row items-center gap-related text-caption text-muted-foreground",
        className
      )}
    >
      {variant === "separator" ? <Separator className="flex-1" /> : null}
      {children}
      {variant === "separator" ? <Separator className="flex-1" /> : null}
    </Box>
  );

  return (
    <MarkerContext.Provider value={variant}>
      {variant === "border" ? (
        <Box className="w-full gap-related">
          {row}
          <Separator />
        </Box>
      ) : (
        row
      )}
    </MarkerContext.Provider>
  );
};

const MarkerIcon = ({ className, ...props }: BoxProps) => (
  <Box aria-hidden {...props} className={cn("size-4 shrink-0", className)} />
);

const MarkerContent = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      "shrink",
      React.useContext(MarkerContext) === "separator" && "text-center",
      className
    )}
  />
);

export { Marker, MarkerContent, MarkerIcon };

export type { MarkerProps };
