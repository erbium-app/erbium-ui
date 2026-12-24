import {
  Tabs as TabsPrimitive,
  useTabsIndicator,
} from "@erbium-ui/react-native/tabs";
import type {
  TabsListProps as TabsListPrimitiveProps,
  TabsPanelProps,
  TabsRootProps,
  TabsTabProps,
} from "@erbium-ui/react-native/tabs";
import { Pressable } from "react-native";

import { SlidingPill } from "#components/sliding-pill";
import { scoped } from "#components/text-scope";
import { hitSlopFor } from "#lib/hit-slop";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

const Tabs = ({ className, ...props }: Styled<TabsRootProps>) => (
  <TabsPrimitive.Root {...props} className={cn("gap-related", className)} />
);

/** The pill under the open tab. */
const TabsIndicator = () => (
  <TabsPrimitive.Indicator>
    <SlidingPill rect={useTabsIndicator()} />
  </TabsPrimitive.Indicator>
);

const TabsList = ({
  children,
  className,
  ...props
}: Styled<TabsListPrimitiveProps>) => (
  <TabsPrimitive.List
    {...props}
    {...scoped(
      cn(
        "min-h-control flex-row items-center self-start rounded-lg surface-well p-0.75",
        className
      ),
      <>
        <TabsIndicator />
        {children}
      </>
    )}
  />
);

const TabsTrigger = ({
  children,
  className,
  ...props
}: Styled<TabsTabProps>) => (
  <TabsPrimitive.Tab
    hitSlop={hitSlopFor(28)}
    // The label's colour follows the state, so the row is built from it.
    render={(tab, { selected }) => (
      <Pressable
        {...tab}
        {...scoped(
          cn(
            "min-h-6.5 shrink flex-row items-center justify-center gap-tight rounded-md px-control-inset text-control-sm text-muted-foreground data-disabled:opacity-50",
            selected && "text-foreground",
            className
          ),
          children,
          "size-control-icon"
        )}
      />
    )}
    {...props}
  />
);

const TabsContent = ({
  children,
  className,
  ...props
}: Styled<TabsPanelProps>) => (
  <TabsPrimitive.Panel
    {...props}
    {...scoped(cn("text-control", className), children)}
  />
);

export { Tabs, TabsContent, TabsList, TabsTrigger };
