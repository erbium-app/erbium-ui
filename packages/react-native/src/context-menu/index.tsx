import type {
  AccessibilityActionEvent,
  GestureResponderEvent,
} from "react-native";

import { menuParts, useMenuPopup } from "#internal/menu-parts";
import type { MenuPositionerProps } from "#internal/menu-parts";
import { Part } from "#internal/part";
import type { PressablePartProps } from "#internal/part";
import type { PopupTriggerState } from "#internal/popup";

interface ContextMenuTriggerProps extends Omit<
  PressablePartProps<PopupTriggerState>,
  "disabled"
> {
  /** What screen readers call the action that opens the menu. @default "Open menu" */
  actionLabel?: string | undefined;
  /** Stops a long press from opening the menu. Presses still work. @default false */
  disabled?: boolean | undefined;
}

/**
 * The area that opens the menu on a long press, where the finger is. Screen readers get an action
 * for it, and the menu opens beside the area.
 */
const Trigger = ({
  actionLabel = "Open menu",
  disabled = false,
  ...props
}: ContextMenuTriggerProps) => {
  const { open, setAnchorRect, setOpen, triggerRef } = useMenuPopup(
    "ContextMenu.Trigger"
  );

  return (
    <Part
      as="pressable"
      own={{
        accessibilityActions: disabled
          ? undefined
          : [{ label: actionLabel, name: "open-menu" }],
        collapsable: false,
        onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) => {
          if (nativeEvent.actionName === "open-menu" && !disabled) {
            setAnchorRect(null);
            setOpen(true, "accessibility-action");
          }
        },
        onLongPress: disabled
          ? undefined
          : (event: GestureResponderEvent) => {
              const { pageX, pageY } = event.nativeEvent;
              setAnchorRect({ height: 0, width: 0, x: pageX, y: pageY });
              setOpen(true, "long-press", event);
            },
      }}
      ownRef={triggerRef}
      props={props}
      state={{ disabled, open }}
    />
  );
};

const Positioner = (props: MenuPositionerProps) => (
  <menuParts.Positioner align="start" {...props} />
);

/** A menu for one thing on the screen, opened by a long press on it. */
const ContextMenu = { ...menuParts, Positioner, Trigger };

export { ContextMenu };

export type { ContextMenuTriggerProps };

export type { PopupChangeDetails as ContextMenuChangeDetails } from "#internal/popup";

export type {
  MenuBackdropProps as ContextMenuBackdropProps,
  MenuCheckboxItemProps as ContextMenuCheckboxItemProps,
  MenuGroupLabelProps as ContextMenuGroupLabelProps,
  MenuGroupProps as ContextMenuGroupProps,
  MenuItemIndicatorProps as ContextMenuItemIndicatorProps,
  MenuItemProps as ContextMenuItemProps,
  MenuPopupProps as ContextMenuPopupProps,
  MenuPortalProps as ContextMenuPortalProps,
  MenuPositionerProps as ContextMenuPositionerProps,
  MenuRadioGroupProps as ContextMenuRadioGroupProps,
  MenuRadioItemProps as ContextMenuRadioItemProps,
  MenuRootProps as ContextMenuRootProps,
  MenuSeparatorProps as ContextMenuSeparatorProps,
} from "#internal/menu-parts";
