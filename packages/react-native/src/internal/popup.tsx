import * as React from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import type {
  GestureResponderEvent,
  LayoutChangeEvent,
  PressableProps,
} from "react-native";

import { useDirection } from "#direction/index";
import { Portal, usePortalInsets } from "#portal/index";
import type { PortalProps } from "#portal/index";

import { useAccessibilityFocusScope } from "./accessibility-focus";
import type { ChangeDetails } from "./change-details";
import { createPartContext } from "./context";
import type { ViewElement } from "./elements";
import { Part, useComposedRefs } from "./part";
import type {
  PressablePartProps,
  TextPartProps,
  ViewPartProps,
  StateValues,
} from "./part";
import { getPosition } from "./position";
import type { Align, Insets, PhysicalSide, Rect, Side, Size } from "./position";
import { useBackHandler } from "./use-back-handler";
import { useControlledState } from "./use-controlled-state";
import type { RequestChange } from "./use-controlled-state";
import { useKeyboardTop } from "./use-keyboard";
import { useStableCallback } from "./use-stable-callback";

/** Why a popup opened or closed. */
type PopupReason =
  | "accessibility-action"
  | "accessibility-escape"
  | "back-button"
  | "close-press"
  | "delay"
  | "imperative-action"
  | "item-press"
  | "long-press"
  | "outside-press"
  | "swipe"
  | "trigger-press";

type PopupChangeDetails = ChangeDetails<PopupReason>;

interface PopupRootProps {
  children?: React.ReactNode;
  /** Whether it starts open, when the primitive holds the state. @default false */
  defaultOpen?: boolean | undefined;
  /** Runs when it opens or closes. `details.cancel()` keeps it as it is. */
  onOpenChange?:
    | ((open: boolean, details: PopupChangeDetails) => void)
    | undefined;
  /** Whether it is open, when the consumer holds the state. */
  open?: boolean | undefined;
}

interface PopupContext {
  /** A point or area to open at instead of the trigger. */
  anchorRect: Rect | null;
  id: string;
  /** The popup this one opened inside of, within the same family. */
  parent: PopupContext | null;
  open: boolean;
  setAnchorRect: (rect: Rect | null) => void;
  setOpen: RequestChange<boolean, PopupReason>;
  triggerRef: React.RefObject<ViewElement | null>;
}

interface PopupState extends StateValues {
  open: boolean;
}

interface PopupTriggerState extends PopupState {
  disabled: boolean;
}

interface PositionerState extends PopupState {
  align: Align;
  side: PhysicalSide;
}

interface PopupPortalProps extends Pick<PortalProps, "children" | "contexts"> {
  /** Leaves the popup open when the user presses outside it. @default false */
  disablePointerDismissal?: boolean | undefined;
}

interface PositionerOwnProps {
  align?: Align | undefined;
  alignOffset?: number | undefined;
  /** Room to keep clear at the screen's edges, besides the provider's insets. @default 8 */
  collisionPadding?: number | undefined;
  side?: Side | undefined;
  sideOffset?: number | undefined;
}

type PositionerProps = ViewPartProps<PositionerState> & PositionerOwnProps;

interface PositionerContext {
  /** The width of what the popup opened from. */
  anchorWidth: number;
  /** The room between the anchor and the edge of the screen. */
  availableHeight: number;
  side: PhysicalSide;
}

const [PositionContext, usePositioner] =
  createPartContext<PositionerContext>("Positioner");

const useControlledOpen = (
  { defaultOpen = false, onOpenChange, open }: Omit<PopupRootProps, "children">,
  parent: PopupContext | null = null
): PopupContext => {
  const id = React.useId();
  const triggerRef = React.useRef<ViewElement>(null);
  const [anchorRect, setAnchorRect] = React.useState<Rect | null>(null);

  const [isOpen, setOpen] = useControlledState<boolean, PopupReason>({
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    value: open,
  });

  return React.useMemo(
    () => ({
      open: isOpen,
      anchorRect,
      id,
      parent,
      setAnchorRect,
      setOpen,
      triggerRef,
    }),
    [anchorRect, id, isOpen, parent, setOpen]
  );
};

const measure = (view: ViewElement | null, callback: (rect: Rect) => void) => {
  view?.measureInWindow((x, y, width, height) => {
    callback({ height, width, x, y });
  });
};

const claimTouch = () => true;

interface OutsidePressProps {
  /** Leaves the popup open. */
  disabled: boolean;
  popup: PopupContext;
}

/** Fills the layer behind a modal popup and closes it on a press. */
const OutsidePress = ({ disabled, popup }: OutsidePressProps) => (
  <Pressable
    // Screen readers leave with the escape gesture or the back button instead.
    accessible={false}
    importantForAccessibility="no"
    onPress={(event) => {
      if (!disabled) {
        popup.setOpen(false, "outside-press", event);
      }
    }}
    style={StyleSheet.absoluteFill}
    testID="erbium-outside-press"
  />
);

/** How much of a view the keyboard covers. Give the view `ref` and `onLayout`. */
const useKeyboardOverlap = () => {
  const keyboardTop = useKeyboardTop();
  const ref = React.useRef<ViewElement>(null);
  const [bottom, setBottom] = React.useState(0);

  const onLayout = React.useCallback(() => {
    measure(ref.current, ({ height, y }) => {
      setBottom(y + height);
    });
  }, []);

  return {
    onLayout,
    overlap: keyboardTop === null ? 0 : Math.max(0, bottom - keyboardTop),
    ref,
  };
};

interface PopupOptions {
  /** The root's name, for errors. */
  name: string;
  /** Whether screen readers leave everything else while it is open. */
  modal: boolean;
}

/**
 * The parts every popup shares. Each family makes its own set, so a menu inside a dialog closes
 * the menu, and a `Close` finds the root it was written for.
 */
const createPopup = ({ modal, name }: PopupOptions) => {
  const [Context, usePopup] = createPartContext<PopupContext>(`${name}.Root`);

  const PopupPortal = ({
    children,
    contexts,
    disablePointerDismissal = false,
  }: PopupPortalProps) => {
    const popup = usePopup(`${name}.Portal`);

    if (!popup.open) {
      return null;
    }

    return (
      <Portal contexts={contexts} modal={modal}>
        <Context.Provider value={popup}>
          {modal ? (
            <OutsidePress disabled={disablePointerDismissal} popup={popup} />
          ) : null}
          {children}
        </Context.Provider>
      </Portal>
    );
  };

  /** The veil behind the popup. Presses go through it and count as outside. */
  const Backdrop = (props: ViewPartProps<PopupState>) => {
    const { open } = usePopup(`${name}.Backdrop`);

    return (
      <Part
        as="view"
        own={{ pointerEvents: "none", style: StyleSheet.absoluteFill }}
        props={props}
        state={{ open }}
      />
    );
  };

  /** Places the popup beside its trigger and keeps it on screen. */
  // oxlint-disable-next-line complexity -- the defaults of its props count as branches.
  const Positioner = ({
    align = "center",
    alignOffset = 0,
    children,
    collisionPadding = 8,
    side = "bottom",
    sideOffset = 0,
    ...props
  }: PositionerProps) => {
    const { anchorRect, open, triggerRef } = usePopup(`${name}.Positioner`);
    const direction = useDirection();
    const insets = usePortalInsets();
    const screen = useWindowDimensions();
    const keyboardTop = useKeyboardTop();
    const layerRef = React.useRef<ViewElement>(null);
    const [size, setSize] = React.useState<Size | null>(null);

    const [area, setArea] = React.useState<{
      anchor: Rect;
      layer: Rect;
    } | null>(null);

    const update = useStableCallback(() => {
      measure(layerRef.current, (layer) => {
        if (anchorRect !== null) {
          setArea({ anchor: anchorRect, layer });

          return;
        }

        // oxlint-disable-next-line sonarjs/no-nested-functions -- the anchor is measured after the layer it is placed in.
        measure(triggerRef.current, (anchor) => {
          setArea({ anchor, layer });
        });
      });
    });

    React.useLayoutEffect(() => {
      update();
    }, [anchorRect, screen.height, screen.width, update]);

    const layerBottom = area === null ? 0 : area.layer.y + area.layer.height;

    const covered =
      keyboardTop === null ? 0 : Math.max(0, layerBottom - keyboardTop);

    const padding: Insets = {
      bottom: Math.max(insets.bottom, covered) + collisionPadding,
      left: insets.left + collisionPadding,
      right: insets.right + collisionPadding,
      top: insets.top + collisionPadding,
    };

    const position =
      area === null
        ? null
        : getPosition({
            align,
            alignOffset,
            // Window coordinates, less wherever the layer itself starts.
            anchor: {
              ...area.anchor,
              x: area.anchor.x - area.layer.x,
              y: area.anchor.y - area.layer.y,
            },
            direction,
            padding,
            popup: size ?? { height: 0, width: 0 },
            side,
            sideOffset,
            viewport: area.layer,
          });

    const isPlaced = position !== null && size !== null;
    const landed = position?.side ?? "bottom";
    const anchorWidth = area?.anchor.width ?? 0;
    const availableHeight = position?.availableHeight ?? screen.height;

    const context = React.useMemo(
      () => ({ anchorWidth, availableHeight, side: landed }),
      [anchorWidth, availableHeight, landed]
    );

    /*
     * React Native swaps `left` and `right` in right-to-left layouts, depending on the app. The
     * start edge and a translation mean the same thing either way.
     */
    let translateX = 0;

    if (position !== null && area !== null && size !== null) {
      translateX =
        direction === "rtl"
          ? position.x + size.width - area.layer.width
          : position.x;
    }

    return (
      <View
        collapsable={false}
        onLayout={update}
        pointerEvents="box-none"
        ref={layerRef}
        style={StyleSheet.absoluteFill}
      >
        <Part
          as="view"
          own={{
            onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
              const { height, width } = nativeEvent.layout;

              setSize((current) =>
                current?.height === height && current.width === width
                  ? current
                  : { height, width }
              );
            },
            pointerEvents: "box-none",
            style: {
              maxHeight: availableHeight,
              maxWidth: position?.availableWidth ?? screen.width,
              // Rendered once to learn its size, before there is a place for it.
              opacity: isPlaced ? 1 : 0,
              position: "absolute",
              start: 0,
              top: 0,
              transform: [{ translateX }, { translateY: position?.y ?? 0 }],
            },
          }}
          props={{
            ...props,
            children: (
              <PositionContext.Provider value={context}>
                {children}
              </PositionContext.Provider>
            ),
          }}
          state={{ align, open, side: landed }}
        />
      </View>
    );
  };

  interface PopupProps extends ViewPartProps<PopupState> {
    /** The popup's kind, for screen readers. */
    own?: Record<string, unknown>;
  }

  /** The popup itself: takes accessibility focus, and closes on back and on the escape gesture. */
  const Popup = ({ own, ...props }: PopupProps) => {
    const popup = usePopup(`${name}.Popup`);
    const ref = React.useRef<ViewElement>(null);

    useAccessibilityFocusScope(ref, popup.triggerRef);
    useBackHandler(popup.open, () => {
      popup.setOpen(false, "back-button");
    });

    return (
      <Part
        as="view"
        own={{
          "aria-labelledby": `${popup.id}-title`,
          accessibilityViewIsModal: modal,
          onAccessibilityEscape: () => {
            popup.setOpen(false, "accessibility-escape");
          },
          // Presses inside must not reach the outside-press area behind it.
          onStartShouldSetResponder: claimTouch,
          style: { flexShrink: 1 },
          ...own,
        }}
        ownRef={ref}
        props={props}
        state={{ open: popup.open }}
      />
    );
  };

  const Trigger = ({
    disabled = false,
    ...props
  }: PressablePartProps<PopupTriggerState>) => {
    const { open, setOpen, triggerRef } = usePopup(`${name}.Trigger`);

    return (
      <Part
        as="pressable"
        own={{
          "aria-expanded": open,
          collapsable: false,
          disabled,
          onPress: (event: GestureResponderEvent) => {
            setOpen(!open, "trigger-press", event);
          },
          role: "button",
        }}
        ownRef={triggerRef}
        props={props}
        state={{ disabled, open }}
      />
    );
  };

  const Close = ({
    disabled = false,
    ...props
  }: PressablePartProps<{ disabled: boolean }>) => {
    const { setOpen } = usePopup(`${name}.Close`);

    return (
      <Part
        as="pressable"
        own={{
          disabled,
          onPress: (event: GestureResponderEvent) => {
            setOpen(false, "close-press", event);
          },
          role: "button",
        }}
        props={props}
        state={{ disabled }}
      />
    );
  };

  const Title = (props: TextPartProps) => {
    const { id } = usePopup(`${name}.Title`);

    return (
      <Part
        as="text"
        own={{ id: `${id}-title`, role: "heading" }}
        props={props}
        state={{}}
      />
    );
  };

  const Description = (props: TextPartProps) => {
    usePopup(`${name}.Description`);

    return <Part as="text" props={props} state={{}} />;
  };

  return {
    Portal: PopupPortal,
    Backdrop,
    Close,
    Context,
    Description,
    Popup,
    Positioner,
    Title,
    Trigger,
    usePopup,
  };
};

export {
  createPopup,
  measure,
  OutsidePress,
  useControlledOpen,
  useComposedRefs,
  useKeyboardOverlap,
  usePositioner,
};

export type {
  PopupChangeDetails,
  PopupContext,
  PopupPortalProps,
  PopupReason,
  PopupRootProps,
  PopupState,
  PopupTriggerState,
  PositionerContext,
  PositionerProps,
  PositionerState,
  PressableProps,
};
