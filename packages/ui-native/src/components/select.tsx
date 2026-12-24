import {
  Select as SelectPrimitive,
  useSelectPositioner,
} from "@erbium-ui/react-native/select";
import type {
  SelectGroupLabelProps,
  SelectGroupProps,
  SelectItemProps as SelectItemPrimitiveProps,
  SelectItemState,
  SelectPopupProps,
  SelectPortalProps,
  SelectPositionerProps,
  SelectSeparatorProps,
  SelectTriggerProps as SelectTriggerPrimitiveProps,
  SelectValueProps as SelectValuePrimitiveProps,
} from "@erbium-ui/react-native/select";
import type * as React from "react";
import { View } from "react-native";
import Animated from "react-native-reanimated";

import { useJoinedClassName } from "#components/joined";
import { scoped } from "#components/text-scope";
import { buttonIconClassNames, buttonClassNames } from "#lib/button-variants";
import { hitSlopFor } from "#lib/hit-slop";
import { motion } from "#lib/motion";
import { rowClassName } from "#lib/row-class";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Icon } from "./icon";
import { ScrollList } from "./scroll-list";
import { Separator } from "./separator";

const Select = SelectPrimitive.Root;

type SelectValueProps = Omit<SelectValuePrimitiveProps, "className"> & {
  className?: string | undefined;
};

const SelectValue = ({ className, ...props }: SelectValueProps) => (
  <SelectPrimitive.Value
    numberOfLines={1}
    {...props}
    className={({ placeholder }) =>
      cn(
        "shrink grow text-control-sm",
        placeholder ? "text-muted-foreground" : "text-foreground",
        className
      )
    }
  />
);

interface SelectTriggerProps extends Styled<SelectTriggerPrimitiveProps> {
  size?: "sm" | "default" | undefined;
}

const SelectTrigger = ({
  children,
  className,
  size = "default",
  ...props
}: SelectTriggerProps) => (
  <SelectPrimitive.Trigger
    hitSlop={hitSlopFor(size === "sm" ? 28 : 32)}
    {...props}
    {...scoped(
      cn(
        "flex-row items-center justify-between self-start rounded-lg surface-control text-foreground data-disabled:opacity-50",
        buttonClassNames[size],
        useJoinedClassName(),
        className
      ),
      <>
        {children}
        <Icon className="text-muted-foreground" name="chevron-down" />
      </>,
      buttonIconClassNames[size]
    )}
  />
);

interface SelectContentProps
  extends
    Styled<SelectPopupProps>,
    Pick<
      SelectPositionerProps,
      "align" | "alignOffset" | "side" | "sideOffset"
    >,
    Pick<SelectPortalProps, "contexts"> {}

/** The list's surface, at least as wide as what it opened from. */
const SelectSurface = ({
  children,
  className,
  ...props
}: Styled<SelectPopupProps>) => {
  const { anchorWidth } = useSelectPositioner("SelectContent");

  return (
    <SelectPrimitive.Popup
      render={
        <Animated.View entering={motion.popupIn} exiting={motion.popupOut} />
      }
      style={{ minWidth: anchorWidth }}
      {...props}
      {...scoped(
        cn(
          "min-w-36 rounded-lg surface-overlay text-popover-foreground",
          className
        ),
        <ScrollList>{children}</ScrollList>
      )}
    />
  );
};

const SelectContent = ({
  align = "start",
  alignOffset,
  contexts,
  side = "bottom",
  sideOffset = 4,
  ...props
}: SelectContentProps) => (
  <SelectPrimitive.Portal contexts={contexts}>
    <SelectPrimitive.Positioner
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
    >
      <SelectSurface {...props} />
    </SelectPrimitive.Positioner>
  </SelectPrimitive.Portal>
);

const SelectGroup = ({ className, ...props }: Styled<SelectGroupProps>) => (
  <SelectPrimitive.Group {...props} className={cn("gap-joined", className)} />
);

const SelectLabel = ({
  className,
  ...props
}: Styled<SelectGroupLabelProps>) => (
  <SelectPrimitive.GroupLabel
    {...props}
    className={cn(
      "px-2 py-1.5 text-control-sm text-muted-foreground",
      className
    )}
  />
);

interface SelectItemProps extends Omit<
  Styled<SelectItemPrimitiveProps>,
  "children"
> {
  /** The option's label. It also names the value in the trigger. */
  children: string;
  /** What stands before the label, such as an icon. */
  startContent?: React.ReactNode;
}

/* The row's surface only: the label sets its own text classes. */
const itemClassName = ({ selected }: SelectItemState) =>
  selected ? "bg-accent-pressed" : undefined;

const SelectItem = ({
  children,
  className,
  startContent,
  ...props
}: SelectItemProps) => {
  const row = scoped(
    cn(rowClassName, className),
    startContent,
    buttonIconClassNames.default
  );

  return (
    <SelectPrimitive.Item
      {...props}
      className={(state) => cn(row.className, itemClassName(state))}
    >
      {row.children}
      <SelectPrimitive.ItemText className="shrink grow text-control-sm text-popover-foreground">
        {children}
      </SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator>
        <Icon className="size-control-icon" name="check" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
};

const SelectSeparator = ({
  className,
  ...props
}: Styled<SelectSeparatorProps>) => (
  <View {...props} className={cn("-mx-1 my-1", className)}>
    <Separator />
  </View>
);

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};

export type {
  SelectContentProps,
  SelectItemProps,
  SelectTriggerProps,
  SelectValueProps,
};
