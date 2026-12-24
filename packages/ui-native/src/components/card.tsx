import * as React from "react";

import { endsWith, splitChildren } from "#lib/children";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Text } from "./text";
import type { TextProps } from "./text";

type CardSize = "default" | "sm";

const CardSizeContext = React.createContext<CardSize>("default");

const insetClassNames = { default: "px-panel", sm: "px-3" };

const useInsetClassName = () =>
  insetClassNames[React.useContext(CardSizeContext)];

interface CardProps extends BoxProps {
  size?: CardSize | undefined;
}

/** One subject on a surface of its own. */
const Card = ({
  children,
  className,
  size = "default",
  ...props
}: CardProps) => {
  const media = endsWith(children, CardMedia);
  const footer = endsWith(children, CardFooter);

  return (
    <CardSizeContext.Provider value={size}>
      <Box
        {...props}
        className={cn(
          "overflow-hidden rounded-xl surface-panel text-caption text-card-foreground",
          size === "sm" ? "gap-3 py-3" : "gap-4 py-panel",
          media.first && "pt-0",
          (media.last || footer.last) && "pb-0",
          className
        )}
      >
        {children}
      </Box>
    </CardSizeContext.Provider>
  );
};

/** A picture or video across the card's width. */
const CardMedia = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn("overflow-hidden", className)} />
);

/** The title and description. A `CardAction` directly inside stands at the end. */
const CardHeader = ({ children, className, ...props }: BoxProps) => {
  const { parts, rest } = splitChildren(children, CardAction);

  return (
    <Box
      {...props}
      className={cn(
        "flex-row items-start gap-related",
        useInsetClassName(),
        className
      )}
    >
      <Box className="flex-1 gap-tight">{rest}</Box>
      {parts}
    </Box>
  );
};

const CardTitle = ({ className, ...props }: TextProps) => (
  <Text
    role="heading"
    {...props}
    className={cn(
      React.useContext(CardSizeContext) === "sm"
        ? "font-sans-semibold text-caption"
        : "text-subtitle",
      className
    )}
  />
);

const CardDescription = ({ className, ...props }: TextProps) => (
  <Text
    {...props}
    className={cn("text-caption text-muted-foreground", className)}
  />
);

const CardAction = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn("shrink-0", className)} />
);

const CardContent = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn(useInsetClassName(), className)} />
);

const CardFooter = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      "mt-auto flex-row items-center gap-related surface-footer",
      React.useContext(CardSizeContext) === "sm" ? "p-panel-sm" : "p-panel",
      className
    )}
  />
);

export {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardMedia,
  CardTitle,
};

export type { CardProps };
