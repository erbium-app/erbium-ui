import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import type { ReactNode } from "react";

import { cn } from "#lib/utils";

import { Chip, ChipLabel, ChipMedia } from "./chip";
import type { ChipProps } from "./chip";
import {
  segmentedIndicatorClass,
  segmentedItemClass,
  segmentedTrackClass,
} from "./segmented-control";

const Tabs = ({
  className,
  orientation = "horizontal",
  ...props
}: TabsPrimitive.Root.Props) => (
  <TabsPrimitive.Root
    data-slot="tabs"
    data-orientation={orientation}
    orientation={orientation}
    className={cn(
      "group/tabs flex gap-related data-horizontal:flex-col",
      className
    )}
    {...props}
  />
);

interface TabsListProps extends TabsPrimitive.List.Props {
  variant?: "segmented" | "chips";
}

const TabsList = ({
  variant = "segmented",
  className,
  children,
  ...props
}: TabsListProps) => (
  <TabsPrimitive.List
    data-slot="tabs-list"
    data-variant={variant}
    className={cn(
      variant === "chips"
        ? "flex min-w-0 items-center gap-tight"
        : segmentedTrackClass,
      "group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col",
      className
    )}
    {...props}
  >
    {children}
    {variant === "segmented" && (
      <TabsPrimitive.Indicator
        data-slot="tabs-indicator"
        // Base UI measures the active tab relative to this list, so a CSS transition on those
        // values moves the indicator only within the list. A page-level layout animation would
        // also replay every shift of the list itself, such as content above it changing height.
        className={cn(
          segmentedIndicatorClass,
          "h-(--active-tab-height) w-(--active-tab-width) translate-x-(--active-tab-left) translate-y-(--active-tab-top)"
        )}
      />
    )}
  </TabsPrimitive.List>
);

const TabsTrigger = ({ className, ...props }: TabsPrimitive.Tab.Props) => (
  <TabsPrimitive.Tab
    data-slot="tabs-trigger"
    className={cn(
      segmentedItemClass,
      "group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start data-active:text-foreground",
      className
    )}
    {...props}
  />
);

interface TabsChipProps extends TabsPrimitive.Tab.Props {
  media?: ReactNode;
  close?: ReactNode;
  radius?: ChipProps["radius"];
  size?: ChipProps["size"];
}

// Keep the close button outside the tab so closing never activates its panel.
const TabsChip = ({
  children,
  className,
  media,
  close,
  radius,
  size,
  ...props
}: TabsChipProps) => (
  <Chip
    variant="subtle"
    radius={radius}
    size={size}
    className="gap-0 px-0 has-data-disabled:opacity-50 has-data-active:bg-accent-selected has-data-active:text-foreground"
  >
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "inline-flex min-w-0 flex-1 items-center gap-tight self-stretch rounded-[inherit] px-2 focus-inset",
        className
      )}
      {...props}
    >
      {media !== null && media !== undefined && <ChipMedia>{media}</ChipMedia>}
      <ChipLabel>{children}</ChipLabel>
    </TabsPrimitive.Tab>
    {close}
  </Chip>
);

const TabsContent = ({ className, ...props }: TabsPrimitive.Panel.Props) => (
  <TabsPrimitive.Panel
    data-slot="tabs-content"
    className={cn("flex-1 text-control outline-none", className)}
    {...props}
  />
);

export { Tabs, TabsList, TabsTrigger, TabsChip, TabsContent };
