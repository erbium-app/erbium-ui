import * as React from "react";
import { Keyboard, StyleSheet, View } from "react-native";

import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  TextPartProps,
  ViewPartProps,
} from "#internal/part";
import {
  createPopup,
  OutsidePress,
  useControlledOpen,
  useKeyboardOverlap,
} from "#internal/popup";
import type {
  PopupChangeDetails,
  PopupPortalProps,
  PopupRootProps,
  PopupState,
  PopupTriggerState,
} from "#internal/popup";
import { useControlledState } from "#internal/use-controlled-state";
import { Portal, usePortalInsets } from "#portal/index";

import { toDetents } from "./core";
import type { DrawerDetent, DrawerSnapPoint } from "./core";

const popup = createPopup({ modal: true, name: "Drawer" });

type DrawerChangeDetails = PopupChangeDetails;

interface DrawerRootProps extends PopupRootProps {
  /** The snap point it opens at, when the primitive holds it. The first one by default. */
  defaultSnapPoint?: DrawerSnapPoint | null | undefined;
  /** Runs when a swipe takes the drawer to another snap point. */
  onSnapPointChange?:
    | ((
        snapPoint: DrawerSnapPoint | null,
        details: DrawerChangeDetails
      ) => void)
    | undefined;
  /** The snap point it rests at, when the consumer holds it. */
  snapPoint?: DrawerSnapPoint | null | undefined;
  /** The heights it rests at, from the lowest up. Without any it is as tall as its content. */
  snapPoints?: readonly DrawerSnapPoint[] | undefined;
}

type DrawerTriggerProps = PressablePartProps<PopupTriggerState>;

type DrawerPortalProps = PopupPortalProps;

type DrawerBackdropProps = ViewPartProps<PopupState>;

interface DrawerViewportState extends PopupState {
  /** Whether the keyboard has moved the drawer up. */
  keyboard: boolean;
}

type DrawerViewportProps = ViewPartProps<DrawerViewportState>;

type DrawerPopupProps = ViewPartProps<PopupState>;

type DrawerTitleProps = TextPartProps;

type DrawerDescriptionProps = TextPartProps;

type DrawerCloseProps = PressablePartProps<{ disabled: boolean }>;

/** What the component that draws the sheet needs, and what it reports back. */
interface DrawerSheet {
  /** The heights the sheet moves between. The first is closed. */
  detents: DrawerDetent[];
  /** The height to be at now. */
  index: number;
  /** Call when a swipe picks another height. */
  onIndexChange: (index: number) => void;
  /** Call when the sheet has come to rest. A closed drawer unmounts then. */
  onSettle: (index: number) => void;
}

interface SheetContext extends DrawerSheet {
  /** Whether the drawer is on screen, which it still is while it closes. */
  mounted: boolean;
}

const [Context, useSheet] = createPartContext<SheetContext>("Drawer.Root");

const [ViewportContext, useViewport] = createPartContext<{
  bottomInset: number;
}>("Drawer.Viewport");

/** Holds whether the drawer is open and where it rests. Renders no element. */
const Root = ({
  children,
  defaultSnapPoint,
  onSnapPointChange,
  snapPoint: snapPointProp,
  snapPoints,
  ...options
}: DrawerRootProps) => {
  const drawer = useControlledOpen(options);
  const { open, setOpen } = drawer;
  const [mounted, setMounted] = React.useState(open);

  const [snapPoint, setSnapPoint] = useControlledState<
    DrawerSnapPoint | null,
    "swipe"
  >({
    defaultValue: defaultSnapPoint ?? snapPoints?.[0] ?? null,
    onChange: onSnapPointChange,
    value: snapPointProp,
  });

  if (open && !mounted) {
    setMounted(true);
  }

  // The keyboard goes with the drawer. Left alone it stays until the drawer has gone.
  React.useEffect(
    () =>
      open
        ? () => {
            Keyboard.dismiss();
          }
        : undefined,
    [open]
  );

  const resting = Math.max(
    0,
    snapPoint === null ? 0 : (snapPoints?.indexOf(snapPoint) ?? 0)
  );

  const target = open ? resting + 1 : 0;

  /*
   * A swipe moves the sheet before anybody agreed to it. The sheet is told its own index for one
   * frame, and then the one to be at, which brings it back when the change was refused.
   */
  const [swipedTo, setSwipedTo] = React.useState<number | null>(null);

  const detents = toDetents(snapPoints);

  const context: SheetContext = {
    detents,
    index: Math.min(swipedTo ?? target, detents.length - 1),
    mounted: mounted || open,
    onIndexChange: (index) => {
      setSwipedTo(index);
      requestAnimationFrame(() => {
        setSwipedTo(null);
      });

      if (index === 0) {
        setOpen(false, "swipe");
      } else {
        setSnapPoint(snapPoints?.[index - 1] ?? null, "swipe");
      }
    },
    onSettle: (index) => {
      if (index === 0 && !open) {
        setMounted(false);
      }
    },
  };

  return (
    <popup.Context.Provider value={drawer}>
      <Context.Provider value={context}>{children}</Context.Provider>
    </popup.Context.Provider>
  );
};

/** Renders the drawer above the app, from when it opens until it has finished closing. */
const DrawerPortal = ({
  children,
  contexts,
  disablePointerDismissal = false,
}: DrawerPortalProps) => {
  const drawer = popup.usePopup("Drawer.Portal");
  const sheet = useSheet("Drawer.Portal");

  if (!sheet.mounted) {
    return null;
  }

  return (
    <Portal contexts={contexts} modal={drawer.open}>
      <popup.Context.Provider value={drawer}>
        <Context.Provider value={sheet}>
          {drawer.open ? (
            <OutsidePress disabled={disablePointerDismissal} popup={drawer} />
          ) : null}
          {children}
        </Context.Provider>
      </popup.Context.Provider>
    </Portal>
  );
};

/** The area the sheet moves in: the screen above the keyboard. */
const Viewport = ({ children, ...props }: DrawerViewportProps) => {
  const { open } = popup.usePopup("Drawer.Viewport");
  const insets = usePortalInsets();
  const { onLayout, overlap, ref } = useKeyboardOverlap();
  // The keyboard already covers the home indicator.
  const bottomInset = overlap > 0 ? 0 : insets.bottom;
  const context = React.useMemo(() => ({ bottomInset }), [bottomInset]);

  return (
    <View
      collapsable={false}
      onLayout={onLayout}
      pointerEvents="box-none"
      ref={ref}
      style={[StyleSheet.absoluteFill, { paddingBottom: overlap }]}
    >
      <ViewportContext.Provider value={context}>
        <Part
          as="view"
          own={{ pointerEvents: "box-none", style: { flex: 1 } }}
          props={{ ...props, children }}
          state={{ keyboard: overlap > 0, open }}
        />
      </ViewportContext.Provider>
    </View>
  );
};

/** The content of the sheet, for screen readers a dialog. */
const Popup = (props: DrawerPopupProps) => (
  <popup.Popup own={{ role: "dialog" }} {...props} />
);

/** The state for the component that draws the sheet, such as a bottom sheet library. */
const useDrawerSheet = (): DrawerSheet => {
  const { detents, index, onIndexChange, onSettle } =
    useSheet("useDrawerSheet");

  return { detents, index, onIndexChange, onSettle };
};

/** Whether the drawer around a component is open, and a way to change it. */
const useDrawerPopup = () => {
  const { open, setOpen } = popup.usePopup("useDrawerPopup");

  return { open, setOpen };
};

/** The room to leave below the content for the home indicator. */
const useDrawerBottomInset = () =>
  useViewport("useDrawerBottomInset").bottomInset;

/**
 * A panel that rises from the bottom of the screen and is swiped away. It holds the state and
 * leaves the sheet and its gesture to a component of your choice, through `useDrawerSheet`.
 */
const Drawer = {
  Backdrop: popup.Backdrop,
  Close: popup.Close,
  Description: popup.Description,
  Portal: DrawerPortal,
  Title: popup.Title,
  Trigger: popup.Trigger,
  Popup,
  Root,
  Viewport,
};

export { Drawer, useDrawerBottomInset, useDrawerPopup, useDrawerSheet };

export type {
  DrawerBackdropProps,
  DrawerChangeDetails,
  DrawerCloseProps,
  DrawerDescriptionProps,
  DrawerDetent,
  DrawerPopupProps,
  DrawerPortalProps,
  DrawerRootProps,
  DrawerSheet,
  DrawerSnapPoint,
  DrawerTitleProps,
  DrawerTriggerProps,
  DrawerViewportProps,
};
