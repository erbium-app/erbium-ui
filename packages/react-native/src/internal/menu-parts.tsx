import * as React from "react";
import type { GestureResponderEvent } from "react-native";

import type { ChangeDetails } from "./change-details";
import { createPartContext } from "./context";
import { Part } from "./part";
import type {
  PressablePartProps,
  TextPartProps,
  ViewPartProps,
  StateValues,
} from "./part";
import { createPopup, useControlledOpen } from "./popup";
import type {
  PopupContext,
  PopupPortalProps,
  PopupRootProps,
  PopupState,
  PopupTriggerState,
  PositionerProps,
} from "./popup";
import { useControlledState } from "./use-controlled-state";

interface MenuItemState extends StateValues {
  disabled: boolean;
}

interface MenuChoiceState extends MenuItemState {
  checked: boolean;
}

type MenuItemChangeDetails = ChangeDetails<"item-press">;

interface MenuItemProps extends Omit<
  PressablePartProps<MenuItemState>,
  "disabled"
> {
  /** Whether a press closes the menu, with every menu it is nested in. @default true */
  closeOnPress?: boolean | undefined;
  /** @default false */
  disabled?: boolean | undefined;
}

interface MenuCheckboxItemProps extends Omit<
  PressablePartProps<MenuChoiceState>,
  "disabled"
> {
  checked?: boolean | undefined;
  /** @default false */
  closeOnPress?: boolean | undefined;
  /** @default false */
  defaultChecked?: boolean | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  onCheckedChange?:
    | ((checked: boolean, details: MenuItemChangeDetails) => void)
    | undefined;
}

interface MenuRadioGroupProps extends ViewPartProps<{ disabled: boolean }> {
  defaultValue?: string | null | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  onValueChange?:
    | ((value: string, details: MenuItemChangeDetails) => void)
    | undefined;
  value?: string | null | undefined;
}

interface MenuRadioItemProps extends Omit<
  PressablePartProps<MenuChoiceState>,
  "disabled"
> {
  /** @default false */
  closeOnPress?: boolean | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  value: string;
}

interface MenuItemIndicatorProps extends ViewPartProps<MenuChoiceState> {
  /** Keeps the mark mounted while the item is not checked. @default false */
  keepMounted?: boolean | undefined;
}

type MenuRootProps = PopupRootProps;

type MenuTriggerProps = PressablePartProps<PopupTriggerState>;

type MenuPortalProps = PopupPortalProps;

type MenuBackdropProps = ViewPartProps<PopupState>;

type MenuPositionerProps = PositionerProps;

type MenuPopupProps = ViewPartProps<PopupState>;

type MenuGroupProps = ViewPartProps;

type MenuGroupLabelProps = TextPartProps;

type MenuSeparatorProps = ViewPartProps;

const popup = createPopup({ modal: true, name: "Menu" });

const [ChoiceContext, useChoice] = createPartContext<MenuChoiceState>(
  "Menu.CheckboxItem or Menu.RadioItem"
);

const [RadioContext, useRadioGroup] = createPartContext<{
  disabled: boolean;
  select: (value: string, event: GestureResponderEvent) => boolean;
  value: string | null;
}>("Menu.RadioGroup");

const closeAll = (from: PopupContext, event: GestureResponderEvent) => {
  let current: PopupContext | null = from;

  while (current?.setOpen(false, "item-press", event) === true) {
    current = current.parent;
  }
};

/** Holds whether the menu is open. Renders no element. */
const Root = ({ children, ...options }: MenuRootProps) => (
  <popup.Context.Provider value={useControlledOpen(options)}>
    {children}
  </popup.Context.Provider>
);

/** A menu inside a menu. It opens over its trigger's menu, as a phone has no room beside it. */
const SubmenuRoot = ({ children, ...options }: MenuRootProps) => {
  const parent = popup.usePopup("Menu.SubmenuRoot");

  return (
    <popup.Context.Provider value={useControlledOpen(options, parent)}>
      {children}
    </popup.Context.Provider>
  );
};

const SubmenuTrigger = (props: MenuTriggerProps) => (
  <popup.Trigger role="menuitem" {...props} />
);

const Popup = (props: MenuPopupProps) => (
  <popup.Popup own={{ role: "menu" }} {...props} />
);

const Item = ({
  closeOnPress = true,
  disabled = false,
  ...props
}: MenuItemProps) => {
  const menu = popup.usePopup("Menu.Item");

  return (
    <Part
      as="pressable"
      own={{
        disabled,
        onPress: (event: GestureResponderEvent) => {
          if (closeOnPress) {
            closeAll(menu, event);
          }
        },
        role: "menuitem",
      }}
      props={props}
      state={{ disabled }}
    />
  );
};

const CheckboxItem = ({
  checked: checkedProp,
  closeOnPress = false,
  defaultChecked = false,
  disabled = false,
  onCheckedChange,
  ...props
}: MenuCheckboxItemProps) => {
  const menu = popup.usePopup("Menu.CheckboxItem");

  const [checked, setChecked] = useControlledState<boolean, "item-press">({
    defaultValue: defaultChecked,
    onChange: onCheckedChange,
    value: checkedProp,
  });

  const state = React.useMemo(
    () => ({ checked, disabled }),
    [checked, disabled]
  );

  return (
    <ChoiceContext.Provider value={state}>
      <Part
        as="pressable"
        own={{
          "aria-checked": checked,
          disabled,
          onPress: (event: GestureResponderEvent) => {
            if (setChecked(!checked, "item-press", event) && closeOnPress) {
              closeAll(menu, event);
            }
          },
          // React Native has no role for a menu item with a check; both platforms read this one.
          role: "checkbox",
        }}
        props={props}
        state={state}
      />
    </ChoiceContext.Provider>
  );
};

const RadioGroup = ({
  defaultValue = null,
  disabled = false,
  onValueChange,
  value: valueProp,
  ...props
}: MenuRadioGroupProps) => {
  const [value, setValue] = useControlledState<string | null, "item-press">({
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
      select: (next: string, event: GestureResponderEvent) =>
        setValue(next, "item-press", event),
      disabled,
      value,
    }),
    [disabled, setValue, value]
  );

  return (
    <RadioContext.Provider value={context}>
      <Part
        as="view"
        own={{ role: "radiogroup" }}
        props={props}
        state={{ disabled }}
      />
    </RadioContext.Provider>
  );
};

const RadioItem = ({
  closeOnPress = false,
  disabled = false,
  value,
  ...props
}: MenuRadioItemProps) => {
  const menu = popup.usePopup("Menu.RadioItem");
  const group = useRadioGroup("Menu.RadioItem");
  const isDisabled = disabled || group.disabled;
  const checked = group.value === value;

  const state = React.useMemo(
    () => ({ checked, disabled: isDisabled }),
    [checked, isDisabled]
  );

  return (
    <ChoiceContext.Provider value={state}>
      <Part
        as="pressable"
        own={{
          "aria-checked": checked,
          disabled: isDisabled,
          onPress: (event: GestureResponderEvent) => {
            if (group.select(value, event) && closeOnPress) {
              closeAll(menu, event);
            }
          },
          role: "radio",
        }}
        props={props}
        state={state}
      />
    </ChoiceContext.Provider>
  );
};

/** The mark of a checked checkbox or radio item. */
const ItemIndicator = ({
  keepMounted = false,
  ...props
}: MenuItemIndicatorProps) => {
  const state = useChoice("Menu.ItemIndicator");

  return state.checked || keepMounted ? (
    <Part as="view" props={props} state={state} />
  ) : null;
};

const Group = (props: MenuGroupProps) => (
  <Part as="view" own={{ role: "group" }} props={props} state={{}} />
);

const GroupLabel = (props: MenuGroupLabelProps) => (
  <Part as="text" props={props} state={{}} />
);

const Separator = (props: MenuSeparatorProps) => (
  <Part
    as="view"
    own={{ accessible: false, role: "separator" }}
    props={props}
    state={{}}
  />
);

/**
 * One set of parts for every menu. A context menu differs from a menu only in its trigger, so the
 * same items work in both.
 */
const menuParts = {
  Backdrop: popup.Backdrop,
  CheckboxItemIndicator: ItemIndicator,
  Portal: popup.Portal,
  Positioner: popup.Positioner,
  RadioItemIndicator: ItemIndicator,
  Trigger: popup.Trigger,
  CheckboxItem,
  Group,
  GroupLabel,
  Item,
  Popup,
  RadioGroup,
  RadioItem,
  Root,
  Separator,
  SubmenuRoot,
  SubmenuTrigger,
};

const useMenuPopup = popup.usePopup;

export { menuParts, useMenuPopup };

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
};
