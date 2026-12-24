import * as React from "react";
import type { GestureResponderEvent, LayoutChangeEvent } from "react-native";

import { useDirection } from "#direction/index";
import type { ChangeDetails } from "#internal/change-details";
import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  ViewPartProps,
  StateValues,
} from "#internal/part";
import type { Rect } from "#internal/position";
import { useControlledState } from "#internal/use-controlled-state";

type TabsChangeDetails = ChangeDetails<"tab-press">;

interface TabsState extends StateValues {
  orientation: "horizontal" | "vertical";
}

interface TabsTabState extends TabsState {
  disabled: boolean;
  selected: boolean;
}

interface TabsRootProps extends ViewPartProps<TabsState> {
  defaultValue?: string | null | undefined;
  onValueChange?:
    | ((value: string, details: TabsChangeDetails) => void)
    | undefined;
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical" | undefined;
  /** The open tab, or `null` for none. */
  value?: string | null | undefined;
}

type TabsListProps = ViewPartProps<TabsState>;

interface TabsTabProps extends Omit<
  PressablePartProps<TabsTabState>,
  "disabled"
> {
  /** @default false */
  disabled?: boolean | undefined;
  value: string;
}

/** Where the selected tab is in its list, or `null` before layout. */
type TabsIndicatorProps = Omit<ViewPartProps<TabsState>, "children"> & {
  children?: React.ReactNode | ((rect: Rect) => React.ReactNode);
};

interface TabsPanelProps extends ViewPartProps<TabsState> {
  /** Keeps the panel mounted, out of sight, while another is open. @default false */
  keepMounted?: boolean | undefined;
  value: string;
}

interface TabsContext {
  listWidth: number;
  rects: Readonly<Record<string, Rect>>;
  select: (value: string, event: GestureResponderEvent) => void;
  setListWidth: (width: number) => void;
  setRect: (value: string, rect: Rect) => void;
  state: TabsState;
  value: string | null;
}

const [Context, useTabs] = createPartContext<TabsContext>("Tabs.Root");

/** Holds which tab is open. */
const Root = ({
  defaultValue = null,
  onValueChange,
  orientation = "horizontal",
  value: valueProp,
  ...props
}: TabsRootProps) => {
  const [listWidth, setListWidth] = React.useState(0);
  const [rects, setRects] = React.useState<Record<string, Rect>>({});

  const [value, setValue] = useControlledState<string | null, "tab-press">({
    defaultValue,
    onChange: (next, details) => {
      if (next !== null) {
        onValueChange?.(next, details);
      }
    },
    value: valueProp,
  });

  const context = React.useMemo(
    () => ({
      select: (next: string, event: GestureResponderEvent) => {
        setValue(next, "tab-press", event);
      },
      setRect: (tab: string, rect: Rect) => {
        setRects((current) => ({ ...current, [tab]: rect }));
      },
      state: { orientation },
      listWidth,
      rects,
      setListWidth,
      value,
    }),
    [listWidth, orientation, rects, setValue, value]
  );

  return (
    <Context.Provider value={context}>
      <Part as="view" props={props} state={context.state} />
    </Context.Provider>
  );
};

/** The row of tabs. */
const List = (props: TabsListProps) => {
  const { setListWidth, state } = useTabs("Tabs.List");

  return (
    <Part
      as="view"
      own={{
        onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
          setListWidth(nativeEvent.layout.width);
        },
        role: "tablist",
      }}
      props={props}
      state={state}
    />
  );
};

const Tab = ({ disabled = false, value, ...props }: TabsTabProps) => {
  const tabs = useTabs("Tabs.Tab");
  const selected = tabs.value === value;

  return (
    <Part
      as="pressable"
      own={{
        "aria-selected": selected,
        onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
          tabs.setRect(value, nativeEvent.layout);
        },
        onPress: (event: GestureResponderEvent) => {
          tabs.select(value, event);
        },
        role: "tab",
        disabled,
      }}
      props={props}
      state={{ ...tabs.state, disabled, selected }}
    />
  );
};

/** Where the selected tab is in its list, or `null` before it was laid out. */
const useTabsIndicator = (): Rect | null => {
  const { rects, value } = useTabs("Tabs.Indicator");

  return (value === null ? undefined : rects[value]) ?? null;
};

/** Marks the selected tab. Place it inside the list; it covers the tab it marks. */
const Indicator = ({ children, ...props }: TabsIndicatorProps) => {
  const { listWidth, state } = useTabs("Tabs.Indicator");
  const direction = useDirection();
  const rect = useTabsIndicator();

  if (rect === null) {
    return null;
  }

  return (
    <Part
      as="view"
      own={{
        pointerEvents: "none",
        style: {
          height: rect.height,
          position: "absolute",
          /*
           * Layout is reported from the left edge, but apps may swap `left` and `right` in
           * right-to-left text. The start edge and a translation mean the same either way.
           */
          start: 0,
          top: 0,
          transform: [
            {
              translateX:
                direction === "rtl" ? rect.x + rect.width - listWidth : rect.x,
            },
            { translateY: rect.y },
          ],
          width: rect.width,
        },
      }}
      props={{
        ...props,
        // oxlint-disable-next-line anti-slop/no-runtime-typeof -- children are content or a function of the rect.
        children: typeof children === "function" ? children(rect) : children,
      }}
      state={state}
    />
  );
};

const Panel = ({ keepMounted = false, value, ...props }: TabsPanelProps) => {
  const tabs = useTabs("Tabs.Panel");
  const isOpen = tabs.value === value;

  if (!isOpen && !keepMounted) {
    return null;
  }

  return (
    <Part
      as="view"
      own={{
        role: "tabpanel",
        ...(isOpen ? null : { style: { display: "none" } }),
      }}
      props={props}
      state={tabs.state}
    />
  );
};

/** Panels that share one place, with a row of tabs to choose between them. */
const Tabs = { Indicator, List, Panel, Root, Tab };

export { Tabs, useTabsIndicator };

export type {
  TabsChangeDetails,
  TabsIndicatorProps,
  TabsListProps,
  TabsPanelProps,
  TabsRootProps,
  TabsState,
  TabsTabProps,
  TabsTabState,
};
