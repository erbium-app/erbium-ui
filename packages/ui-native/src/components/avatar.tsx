import { Avatar as AvatarPrimitive } from "@erbium-ui/react-native/avatar";
import type {
  AvatarFallbackProps as AvatarFallbackPrimitiveProps,
  AvatarImageProps as AvatarImagePrimitiveProps,
  AvatarRootProps,
} from "@erbium-ui/react-native/avatar";
import * as React from "react";
import { View } from "react-native";

import { scoped } from "#components/text-scope";
import { mapChildren } from "#lib/children";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";

const sizes = {
  default: {
    badgeClassName: "size-2.5",
    className: "size-8",
    iconClassName: "size-4",
  },
  lg: {
    badgeClassName: "size-3",
    className: "size-10",
    iconClassName: "size-5",
  },
  sm: {
    badgeClassName: "size-2",
    className: "size-6",
    iconClassName: "size-3",
  },
};

type AvatarSize = keyof typeof sizes;

const AvatarSizeContext = React.createContext<AvatarSize>("default");

interface AvatarProps extends Styled<AvatarRootProps> {
  size?: AvatarSize | undefined;
}

const Avatar = ({
  children,
  className,
  size = "default",
  ...props
}: AvatarProps) => (
  <AvatarSizeContext.Provider value={size}>
    <AvatarPrimitive.Root
      {...props}
      {...scoped(
        cn(
          "shrink-0 items-center justify-center rounded-full",
          sizes[size].className,
          className
        ),
        children,
        sizes[size].iconClassName
      )}
    />
  </AvatarSizeContext.Provider>
);

type AvatarImageProps = Omit<AvatarImagePrimitiveProps, "className"> & {
  className?: string | undefined;
};

/** The picture. The fallback shows until it has loaded, and again if it cannot. */
const AvatarImage = ({ className, ...props }: AvatarImageProps) => (
  <AvatarPrimitive.Image
    {...props}
    className={cn("absolute inset-0 z-10 rounded-full", className)}
  />
);

type AvatarFallbackProps = Styled<AvatarFallbackPrimitiveProps>;

/** Initials or an icon. */
const AvatarFallback = ({
  children,
  className,
  ...props
}: AvatarFallbackProps) => (
  <AvatarPrimitive.Fallback
    {...props}
    {...scoped(
      cn(
        "absolute inset-0 items-center justify-center rounded-full surface-control text-control-sm text-muted-foreground",
        className
      ),
      children
    )}
  />
);

/** A mark on the avatar's bottom corner, such as whether someone is online. */
const AvatarBadge = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      "absolute inset-e-0 bottom-0 z-30 items-center justify-center rounded-full border border-background bg-primary text-primary-foreground",
      sizes[React.useContext(AvatarSizeContext)].badgeClassName,
      className
    )}
  />
);

interface AvatarGroupProps extends BoxProps {
  /** Which avatar lies over its neighbours. @default "last" */
  topmost?: "first" | "last" | undefined;
}

/** Avatars that overlap. Each stands on a rim in the background's colour. */
const AvatarGroup = ({
  children,
  className,
  topmost = "last",
  ...props
}: AvatarGroupProps) => (
  <Box {...props} className={cn("flex-row items-center self-start", className)}>
    {mapChildren(children, (avatar, index, count) => (
      <View
        className={cn(
          "rounded-full border-2 border-background bg-background",
          index > 0 && "-ms-2"
        )}
        style={topmost === "first" ? { zIndex: count - index } : undefined}
      >
        {avatar}
      </View>
    ))}
  </Box>
);

/** How many more there are, in the shape of an avatar. */
const AvatarGroupCount = ({ children, ...props }: AvatarProps) => (
  <Avatar {...props}>
    <AvatarFallback>{children}</AvatarFallback>
  </Avatar>
);

export {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
};

export type {
  AvatarFallbackProps,
  AvatarGroupProps,
  AvatarImageProps,
  AvatarProps,
};
