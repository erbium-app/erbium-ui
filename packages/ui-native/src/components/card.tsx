import * as React from "react";
import { View } from "react-native";

import { endsWith, mapChildren, splitChildren } from "#lib/children";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Text } from "./text";
import type { TextProps } from "./text";

type CardSize = "default" | "sm";

const CardSizeContext = React.createContext<CardSize>("default");

/** Which edges of a card's section meet another section, rather than the card's own rim. */
const CardMediaEdgesContext = React.createContext({
  bottom: false,
  top: false,
});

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
        {mapChildren(children, (child, index, count) => (
          <CardMediaEdgesContext.Provider
            value={{ bottom: index < count - 1, top: index > 0 }}
          >
            {child}
          </CardMediaEdgesContext.Provider>
        ))}
      </Box>
    </CardSizeContext.Provider>
  );
};

const mediaHairlineClassName =
  "absolute inset-x-0 z-20 h-[0.5px] bg-image-hairline";

/**
 * A picture or video across the card's width. The card's rim already closes its outer edges, so
 * it draws a hairline only where it meets another section.
 */
const CardMedia = ({ children, className, ...props }: BoxProps) => {
  const edges = React.useContext(CardMediaEdgesContext);

  return (
    <Box {...props} className={cn("overflow-hidden", className)}>
      {children}
      {edges.top ? (
        <View
          className={cn(mediaHairlineClassName, "top-0")}
          pointerEvents="none"
        />
      ) : null}
      {edges.bottom ? (
        <View
          className={cn(mediaHairlineClassName, "bottom-0")}
          pointerEvents="none"
        />
      ) : null}
    </Box>
  );
};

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
      "surface-footer-panel mt-auto flex-row items-center gap-related",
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
