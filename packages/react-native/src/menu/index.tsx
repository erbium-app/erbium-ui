import { menuParts } from "#internal/menu-parts";

/** A list of actions that opens from a button. */
const Menu = menuParts;

export { Menu };

export { usePositioner as useMenuPositioner } from "#internal/popup";

export type { PopupChangeDetails as MenuChangeDetails } from "#internal/popup";

export type {
  MenuBackdropProps,
  MenuCheckboxItemProps,
  MenuChoiceState,
  MenuGroupLabelProps,
  MenuGroupProps,
  MenuItemChangeDetails,
  MenuItemIndicatorProps,
  MenuItemProps,
  MenuItemState,
  MenuPopupProps,
  MenuPortalProps,
  MenuPositionerProps,
  MenuRadioGroupProps,
  MenuRadioItemProps,
  MenuRootProps,
  MenuSeparatorProps,
  MenuTriggerProps,
} from "#internal/menu-parts";
