import * as React from "react";
import type { GestureResponderEvent } from "react-native";

import { Part } from "#internal/part";
import type { PressablePartProps, ViewPartProps } from "#internal/part";
import { createPopup, useControlledOpen } from "#internal/popup";
import type {
  PopupChangeDetails,
  PopupPortalProps,
  PopupRootProps,
  PopupState,
  PopupTriggerState,
  PositionerProps,
} from "#internal/popup";
import { useStableCallback } from "#internal/use-stable-callback";

const popup = createPopup({ modal: false, name: "Tooltip" });

interface TooltipRootProps extends PopupRootProps {
  /** How long it stays once the finger lifts, in milliseconds. @default 1500 */
  closeDelay?: number | undefined;
}

type TooltipChangeDetails = PopupChangeDetails;

interface TooltipTriggerProps extends Omit<
  PressablePartProps<PopupTriggerState>,
  "disabled"
> {
  /** Stops the tooltip from opening. Presses still work. @default false */
  disabled?: boolean | undefined;
}

type TooltipPortalProps = Omit<PopupPortalProps, "disablePointerDismissal">;

type TooltipPositionerProps = PositionerProps;

type TooltipPopupProps = ViewPartProps<PopupState>;

const DelayContext = React.createContext(1500);

/** Holds whether the tooltip is open. Renders no element. */
const Root = ({
  children,
  closeDelay = 1500,
  ...options
}: TooltipRootProps) => (
  <DelayContext.Provider value={closeDelay}>
    <popup.Context.Provider value={useControlledOpen(options)}>
      {children}
    </popup.Context.Provider>
  </DelayContext.Provider>
);

/**
 * Shows the tooltip on a long press, and hides it a moment after the finger lifts. A phone has no
 * hover, so few people will find it: the trigger needs a name of its own that says the same.
 */
const Trigger = ({ disabled = false, ...props }: TooltipTriggerProps) => {
  const { open, setOpen, triggerRef } = popup.usePopup("Tooltip.Trigger");
  const closeDelay = React.useContext(DelayContext);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  const closeSoon = useStableCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setOpen(false, "delay");
    }, closeDelay);
  });

  React.useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    []
  );

  return (
    <Part
      as="pressable"
      own={{
        collapsable: false,
        onLongPress: disabled
          ? undefined
          : (event: GestureResponderEvent) => {
              clearTimeout(timer.current);
              setOpen(true, "long-press", event);
            },
        onPressOut: open && !disabled ? closeSoon : undefined,
        role: "button",
      }}
      ownRef={triggerRef}
      props={props}
      state={{ disabled, open }}
    />
  );
};

const Portal = (props: TooltipPortalProps) => <popup.Portal {...props} />;

const Positioner = (props: TooltipPositionerProps) => (
  <popup.Positioner pointerEvents="none" side="top" {...props} />
);

/** The label. It takes no touches and no accessibility focus: the trigger's name covers it. */
const Popup = (props: TooltipPopupProps) => {
  const { open } = popup.usePopup("Tooltip.Popup");

  return (
    <Part
      as="view"
      own={{
        "aria-hidden": true,
        importantForAccessibility: "no-hide-descendants",
        role: "tooltip",
      }}
      props={props}
      state={{ open }}
    />
  );
};

/** A short label for a control that shows only an icon. */
const Tooltip = { Popup, Portal, Positioner, Root, Trigger };

export { Tooltip };

export type {
  TooltipChangeDetails,
  TooltipPopupProps,
  TooltipPortalProps,
  TooltipPositionerProps,
  TooltipRootProps,
  TooltipTriggerProps,
};
