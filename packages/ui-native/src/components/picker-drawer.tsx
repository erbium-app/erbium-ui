import type { DrawerChangeDetails } from "@erbium-ui/react-native/drawer";
import * as React from "react";
import { Pressable, View } from "react-native";
import type { GestureResponderEvent, TextInput } from "react-native";

import { rowClassName } from "#lib/row-class";
import { cn } from "#lib/utils";

import { Drawer, DrawerContent, DrawerPanel } from "./drawer";
import type { DrawerPanelProps, DrawerProps } from "./drawer";
import { Icon } from "./icon";
import { ScrollList } from "./scroll-list";
import { Separator } from "./separator";

/** Tells a list whether it fills a drawer or stands in a page. */
const InDrawerContext = React.createContext(false);

/** A row of a drawer's list, tall enough for a finger. */
const pickerRowClassName = cn(rowClassName, "min-h-11 px-3");

const searchInputClassName = "min-h-0 flex-1 py-0 text-field text-foreground";

/** The one height of a drawer with a search in it. */
const fullHeight = [1] as const;

type PickerPanelProps = Omit<DrawerPanelProps, "disablePointerDismissal">;

const PickerPanel = ({ children, ...props }: PickerPanelProps) => (
  <DrawerPanel {...props}>
    <InDrawerContext.Provider value>{children}</InDrawerContext.Provider>
  </DrawerPanel>
);

interface PickerDrawerProps
  extends
    PickerPanelProps,
    Pick<DrawerProps, "showSwipeHandle" | "snapPoints"> {
  open: boolean;
  /** Returns whether the change stood. */
  setOpen: (
    open: boolean,
    reason: DrawerChangeDetails["reason"],
    event?: GestureResponderEvent
  ) => boolean;
}

/**
 * The drawer a picker opens in. It is as tall as the screen allows: one that follows its content
 * would jump with every letter of a search.
 */
const PickerDrawer = ({
  open,
  setOpen,
  showSwipeHandle,
  snapPoints = fullHeight,
  ...props
}: PickerDrawerProps) => (
  <Drawer
    onOpenChange={(next, details) => {
      if (!setOpen(next, details.reason, details.event)) {
        details.cancel();
      }
    }}
    open={open}
    showSwipeHandle={showSwipeHandle}
    snapPoints={snapPoints}
  >
    <PickerPanel {...props} />
  </Drawer>
);

interface PickerSearchProps {
  /** The input. It gets the ref a press on the row focuses. */
  children: (
    ref: React.RefObject<React.ComponentRef<typeof TextInput> | null>
  ) => React.ReactNode;
  /** What stands before the input instead of the magnifier. */
  startContent?: React.ReactNode;
}

/** The search row at the top of a list. It stays in place while the list scrolls. */
const PickerSearch = ({ children, startContent }: PickerSearchProps) => {
  const input = React.useRef<React.ComponentRef<typeof TextInput>>(null);

  return (
    <View className="shrink-0">
      <Pressable
        accessible={false}
        className="min-h-11 flex-row items-center gap-related px-panel"
        focusable={false}
        onPress={() => {
          input.current?.focus();
        }}
      >
        {startContent ?? (
          <Icon
            className="size-control-icon text-muted-foreground"
            name="search-01"
          />
        )}
        {children(input)}
      </Pressable>
      <Separator />
    </View>
  );
};

interface PickerScrollProps {
  children?: React.ReactNode;
}

/** The part that scrolls: the rest of a drawer, or a few rows in a page. */
const PickerScroll = ({ children }: PickerScrollProps) =>
  React.useContext(InDrawerContext) ? (
    <DrawerContent className="p-1.5">{children}</DrawerContent>
  ) : (
    <View className="max-h-72 shrink">
      <ScrollList>{children}</ScrollList>
    </View>
  );

export {
  fullHeight,
  PickerDrawer,
  pickerRowClassName,
  PickerPanel,
  PickerScroll,
  PickerSearch,
  searchInputClassName,
};

export type { PickerDrawerProps, PickerPanelProps };
