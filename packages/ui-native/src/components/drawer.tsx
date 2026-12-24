import {
  Drawer as DrawerPrimitive,
  useDrawerBottomInset,
  useDrawerSheet,
} from "@erbium-ui/react-native/drawer";
import type {
  DrawerBackdropProps,
  DrawerDescriptionProps as DrawerDescriptionPrimitiveProps,
  DrawerPopupProps,
  DrawerPortalProps,
  DrawerRootProps,
  DrawerTitleProps as DrawerTitlePrimitiveProps,
} from "@erbium-ui/react-native/drawer";
import { usePortalInsets } from "@erbium-ui/react-native/portal";
import { BottomSheet } from "@swmansion/react-native-bottom-sheet";
import type { PositionChangeEventData } from "@swmansion/react-native-bottom-sheet";
import * as React from "react";
import { ScrollView, View } from "react-native";
import type { NativeSyntheticEvent } from "react-native";
import Animated, {
  createAnimatedComponent,
  useAnimatedStyle,
  useEvent,
  useSharedValue,
} from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";

import { scoped } from "#components/text-scope";
import { endsWith } from "#lib/children";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Button } from "./button";
import { Icon } from "./icon";

/** The room above a drawer at its full height, below the status bar. */
const topRoom = 24;

/** The widest a drawer gets on a tablet or a phone on its side. */
const maxWidth = 640;

const surfaceStyle = {
  borderCurve: "continuous",
  borderTopLeftRadius: 16,
  borderTopRightRadius: 16,
} as const;

const HandleContext = React.createContext(true);

/** How far the drawer is open, from 0 to the number of its snap points. */
const PositionContext = React.createContext<SharedValue<number> | null>(null);

/** Whether a footer below the content leaves the room for the home indicator. */
const FooterContext = React.createContext(false);

interface DrawerProps extends DrawerRootProps {
  /** @default true */
  showSwipeHandle?: boolean | undefined;
}

/** A panel that rises from the bottom of the screen and is swiped away. */
const Drawer = ({ showSwipeHandle = true, ...props }: DrawerProps) => (
  <HandleContext.Provider value={showSwipeHandle}>
    <DrawerPrimitive.Root {...props} />
  </HandleContext.Provider>
);

const DrawerTrigger = DrawerPrimitive.Trigger;
const DrawerPortal = DrawerPrimitive.Portal;
const DrawerClose = DrawerPrimitive.Close;

/** The veil over the app. It follows the sheet, also under the finger. */
const DrawerOverlay = ({
  className,
  ...props
}: Styled<DrawerBackdropProps>) => {
  const position = React.useContext(PositionContext);

  const fade = useAnimatedStyle(() => ({
    opacity: position === null ? 1 : Math.min(1, position.get()),
  }));

  return (
    <DrawerPrimitive.Backdrop
      render={<Animated.View style={fade} />}
      {...props}
      className={cn("bg-overlay-backdrop", className)}
    />
  );
};

const DrawerSwipeHandle = ({ className, ...props }: BoxProps) => (
  <Box
    accessible={false}
    {...props}
    className={cn("h-5 shrink-0 items-center justify-end", className)}
  >
    <View className="h-1 w-12 rounded-full bg-input" />
  </Box>
);

interface DrawerPanelProps
  extends
    Styled<DrawerPopupProps>,
    Pick<DrawerPortalProps, "contexts" | "disablePointerDismissal"> {
  /** What screen readers call the close button. @default "Close" */
  closeLabel?: string | undefined;
  /** @default false */
  showCloseButton?: boolean | undefined;
}

/** The sheet itself, which the native side moves. */
const DrawerSheet = ({
  children,
  className,
  closeLabel,
  position,
  showCloseButton,
  ...props
}: Omit<DrawerPanelProps, "contexts" | "disablePointerDismissal"> & {
  position: SharedValue<number>;
}) => {
  const sheet = useDrawerSheet();
  const insets = usePortalInsets();
  const showSwipeHandle = React.useContext(HandleContext);
  const fitsContent = sheet.detents.includes("content");

  // Runs on the UI thread, so the veil keeps up with the finger while JavaScript is busy.
  const onPositionChange = useEvent<
    NativeSyntheticEvent<PositionChangeEventData>
  >(
    (event) => {
      "worklet";
      position.set(event.index);
    },
    ["onPositionChange"]
  );

  return (
    <BottomSheet
      {...sheet}
      maxWidth={maxWidth}
      onPositionChange={onPositionChange}
      surface={<View className="absolute inset-0 surface-modal" />}
      surfaceStyle={surfaceStyle}
      topInset={insets.top + topRoom}
      // oxlint-disable-next-line typescript/no-deprecated -- only the overload for FlatList is, and the prop's type matches them all.
      wrapNativeView={createAnimatedComponent}
    >
      <DrawerPrimitive.Popup
        {...props}
        {...scoped(
          cn(
            "text-caption text-popover-foreground",
            fitsContent ? "shrink" : "flex-1",
            className
          ),
          <FooterContext.Provider value={endsWith(children, DrawerFooter).last}>
            {showSwipeHandle ? <DrawerSwipeHandle /> : null}
            {children}
            {showCloseButton === true ? (
              <DrawerClose
                render={
                  <Button
                    aria-label={closeLabel}
                    className="absolute inset-e-2 top-2"
                    size="icon-sm"
                    variant="ghost"
                  >
                    <Icon name="x" />
                  </Button>
                }
              />
            ) : null}
          </FooterContext.Provider>
        )}
      />
    </BottomSheet>
  );
};

/** The drawer's sheet, with its backdrop. */
const DrawerPanel = ({
  closeLabel = "Close",
  contexts = [],
  disablePointerDismissal,
  showCloseButton = false,
  ...props
}: DrawerPanelProps) => {
  const position = useSharedValue(0);

  return (
    <DrawerPortal
      contexts={[HandleContext, ...contexts]}
      disablePointerDismissal={disablePointerDismissal}
    >
      <PositionContext.Provider value={position}>
        <DrawerOverlay />
        <DrawerPrimitive.Viewport>
          <DrawerSheet
            {...props}
            closeLabel={closeLabel}
            position={position}
            showCloseButton={showCloseButton}
          />
        </DrawerPrimitive.Viewport>
      </PositionContext.Provider>
    </DrawerPortal>
  );
};

const DrawerHeader = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn("shrink-0 gap-related px-panel pt-4 pb-3", className)}
  />
);

/** The part that scrolls. A swipe down from its start moves the drawer instead. */
const DrawerContent = ({
  children,
  className,
}: Pick<BoxProps, "children" | "className">) => {
  const content = scoped(cn("px-panel pt-1 pb-4", className), children);
  const hasFooter = React.useContext(FooterContext);
  const bottomInset = useDrawerBottomInset();

  return (
    <ScrollView
      className="shrink grow-0"
      contentContainerClassName={content.className}
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled
    >
      {content.children}
      {hasFooter ? null : <View style={{ height: bottomInset }} />}
    </ScrollView>
  );
};

/** The actions below the content. They stay in place while it scrolls. */
const DrawerFooter = ({ className, style, ...props }: BoxProps) => {
  const bottomInset = useDrawerBottomInset();

  return (
    <Box
      {...props}
      className={cn(
        "mt-auto shrink-0 flex-col-reverse gap-related surface-footer px-panel pt-4",
        className
      )}
      style={[{ paddingBottom: bottomInset + 16 }, style]}
    />
  );
};

type DrawerTitleProps = Styled<DrawerTitlePrimitiveProps>;

const DrawerTitle = ({ className, ...props }: DrawerTitleProps) => (
  <DrawerPrimitive.Title
    {...props}
    className={cn("text-subtitle text-popover-foreground", className)}
  />
);

type DrawerDescriptionProps = Styled<DrawerDescriptionPrimitiveProps>;

const DrawerDescription = ({ className, ...props }: DrawerDescriptionProps) => (
  <DrawerPrimitive.Description
    {...props}
    className={cn("text-caption text-muted-foreground", className)}
  />
);

export {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerPanel,
  DrawerPortal,
  DrawerSwipeHandle,
  DrawerTitle,
  DrawerTrigger,
};

export type { DrawerPanelProps, DrawerProps };
