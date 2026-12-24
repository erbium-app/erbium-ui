import * as React from "react";
import { Pressable } from "react-native";
import type { PressableProps, View } from "react-native";

import { scoped } from "#components/text-scope";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Separator } from "./separator";
import type { SeparatorProps } from "./separator";
import { Text } from "./text";
import type { TextProps } from "./text";

type ItemSize = "default" | "sm" | "xs";

type ItemGroupVariant = "default" | "panel";

const GroupContext = React.createContext<ItemGroupVariant | null>(null);
const SizeContext = React.createContext<ItemSize>("default");

interface ItemGroupProps extends BoxProps {
  /** `panel` puts the items on one surface; part them with an `ItemSeparator`. */
  variant?: ItemGroupVariant | undefined;
}

const ItemGroup = ({
  className,
  variant = "default",
  ...props
}: ItemGroupProps) => (
  <GroupContext.Provider value={variant}>
    <Box
      role="list"
      {...props}
      className={cn(
        "w-full",
        variant === "panel"
          ? "overflow-hidden rounded-xl surface-panel text-card-foreground"
          : "gap-related",
        className
      )}
    />
  </GroupContext.Provider>
);

const ItemSeparator = ({ className, ...props }: SeparatorProps) => (
  <Separator
    {...props}
    className={cn(
      React.useContext(GroupContext) === "panel" ? "mx-1" : "my-1",
      className
    )}
  />
);

const sizes = {
  default: { className: "gap-group p-panel", imageClassName: "size-10" },
  sm: { className: "gap-related p-panel-sm", imageClassName: "size-8" },
  xs: { className: "gap-related px-2.5 py-2", imageClassName: "size-6" },
};

interface ItemProps extends Styled<PressableProps> {
  ref?: React.Ref<React.ComponentRef<typeof View>> | undefined;
  size?: ItemSize | undefined;
  variant?: "card" | "default" | undefined;
}

/** One thing in a list: its picture, name, description and actions. With `onPress` it is a button. */
const Item = ({
  children,
  className,
  ref,
  size = "default",
  variant = "default",
  ...props
}: ItemProps) => {
  const isInPanel = React.useContext(GroupContext) === "panel";

  const isPressable =
    (props.onPress !== undefined && props.onPress !== null) ||
    (props.onLongPress !== undefined && props.onLongPress !== null);

  const content = scoped(
    cn(
      "w-full flex-row flex-wrap items-center rounded-lg text-caption",
      variant === "card" && "surface-panel text-card-foreground",
      sizes[size].className,
      isInPanel && "rounded-none bg-transparent p-panel",
      isPressable && "active:bg-accent",
      className
    ),
    children
  );

  return (
    <SizeContext.Provider value={size}>
      <Pressable
        accessible={isPressable}
        ref={ref}
        role={isPressable ? "button" : undefined}
        {...props}
        disabled={props.disabled === true || !isPressable}
        {...content}
      />
    </SizeContext.Provider>
  );
};

interface ItemMediaProps extends BoxProps {
  variant?: "default" | "icon" | "image" | undefined;
}

const ItemMedia = ({
  className,
  variant = "default",
  ...props
}: ItemMediaProps) => {
  const size = React.useContext(SizeContext);

  return (
    <Box
      {...props}
      className={cn(
        "shrink-0 flex-row items-center justify-center gap-related",
        variant === "image" &&
          cn("overflow-hidden rounded-sm", sizes[size].imageClassName),
        className
      )}
    />
  );
};

const ItemContent = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      "flex-1",
      React.useContext(SizeContext) === "xs" ? "gap-0" : "gap-tight",
      className
    )}
  />
);

const ItemTitle = ({ className, ...props }: TextProps) => (
  <Text
    numberOfLines={1}
    {...props}
    className={cn("text-control", className)}
  />
);

const ItemDescription = ({ className, ...props }: TextProps) => (
  <Text
    numberOfLines={2}
    {...props}
    className={cn(
      React.useContext(SizeContext) === "xs" ? "text-metadata" : "text-caption",
      "text-muted-foreground",
      className
    )}
  />
);

const ItemActions = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn("shrink-0 flex-row items-center gap-related", className)}
  />
);

const ItemHeader = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      "w-full flex-row items-center justify-between gap-related",
      className
    )}
  />
);

const ItemFooter = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      "w-full flex-row items-center justify-between gap-related rounded-md bg-footer p-2",
      className
    )}
  />
);

export {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemHeader,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
};

export type { ItemGroupProps, ItemMediaProps, ItemProps };
