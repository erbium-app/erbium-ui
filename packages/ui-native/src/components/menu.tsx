import { Menu as MenuPrimitive } from "@erbium-ui/react-native/menu";
import type {
  MenuCheckboxItemProps as MenuCheckboxItemPrimitiveProps,
  MenuGroupLabelProps,
  MenuGroupProps,
  MenuItemProps as MenuItemPrimitiveProps,
  MenuPopupProps as MenuPopupPrimitiveProps,
  MenuPortalProps,
  MenuPositionerProps,
  MenuRadioGroupProps,
  MenuRadioItemProps as MenuRadioItemPrimitiveProps,
  MenuSeparatorProps,
  MenuTriggerProps,
} from "@erbium-ui/react-native/menu";
import { Linking, View } from "react-native";
import Animated from "react-native-reanimated";

import { scoped } from "#components/text-scope";
import { motion } from "#lib/motion";
import { rowClassName } from "#lib/row-class";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Icon } from "./icon";
import { ScrollList } from "./scroll-list";
import { Separator } from "./separator";
import { Text } from "./text";
import type { TextProps } from "./text";

const Menu = MenuPrimitive.Root;
const MenuTrigger = MenuPrimitive.Trigger;
const MenuSub = MenuPrimitive.SubmenuRoot;

interface MenuPopupProps
  extends
    Styled<MenuPopupPrimitiveProps>,
    Pick<MenuPortalProps, "contexts">,
    Pick<
      MenuPositionerProps,
      "align" | "alignOffset" | "side" | "sideOffset"
    > {}

/** The surface of a menu, a context menu and a submenu. Its rows scroll when they do not fit. */
const MenuPopup = ({
  align,
  alignOffset,
  children,
  className,
  contexts,
  side,
  sideOffset,
  ...props
}: MenuPopupProps) => (
  <MenuPrimitive.Portal contexts={contexts}>
    <MenuPrimitive.Positioner
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
    >
      <MenuPrimitive.Popup
        render={
          <Animated.View entering={motion.popupIn} exiting={motion.popupOut} />
        }
        {...props}
        {...scoped(
          cn(
            "min-w-40 rounded-lg surface-overlay text-popover-foreground",
            className
          ),
          <ScrollList>{children}</ScrollList>
        )}
      />
    </MenuPrimitive.Positioner>
  </MenuPrimitive.Portal>
);

const MenuContent = ({
  align = "center",
  side = "bottom",
  sideOffset = 4,
  ...props
}: MenuPopupProps) => (
  <MenuPopup align={align} side={side} sideOffset={sideOffset} {...props} />
);

/** A submenu opens over its menu: a phone has no room beside it. */
const MenuSubContent = ({ align = "start", ...props }: MenuPopupProps) => (
  <MenuContent align={align} {...props} />
);

const MenuGroup = ({ className, ...props }: Styled<MenuGroupProps>) => (
  <MenuPrimitive.Group {...props} className={cn("gap-joined", className)} />
);

const MenuLabel = ({ className, ...props }: Styled<MenuGroupLabelProps>) => (
  <MenuPrimitive.GroupLabel
    {...props}
    className={cn(
      "px-2 py-1.5 text-control-sm text-muted-foreground",
      className
    )}
  />
);

const iconClassName = "size-control-icon";

interface MenuItemProps extends Styled<MenuItemPrimitiveProps> {
  variant?: "default" | "error" | undefined;
}

/** An action. Pressing it closes the menu. */
const MenuItem = ({
  children,
  className,
  variant = "default",
  ...props
}: MenuItemProps) => (
  <MenuPrimitive.Item
    {...props}
    {...scoped(
      cn(
        rowClassName,
        variant === "error" && "text-error active:bg-error-interactive",
        className
      ),
      children,
      iconClassName
    )}
  />
);

interface MenuLinkItemProps extends MenuItemProps {
  /** A URL to open outside the app. For a screen of the app pass `onPress`. */
  href?: string | undefined;
}

/** A row that leads somewhere. */
const MenuLinkItem = ({ href, onPress, ...props }: MenuLinkItemProps) => (
  <MenuItem
    role="link"
    {...props}
    onPress={(event) => {
      if (onPress !== undefined && onPress !== null) {
        onPress(event);
      } else if (href !== undefined) {
        void Linking.openURL(href);
      }
    }}
  />
);

const choiceClassName = (checked: boolean, className: string) =>
  cn(className, checked && "bg-accent-pressed");

const MenuCheckboxItem = ({
  children,
  className,
  ...props
}: Styled<MenuCheckboxItemPrimitiveProps>) => {
  const row = scoped(cn(rowClassName, className), children, iconClassName);

  return (
    <MenuPrimitive.CheckboxItem
      {...props}
      className={({ checked }) => choiceClassName(checked, row.className)}
    >
      {row.children}
      <MenuPrimitive.CheckboxItemIndicator className="ms-auto">
        <Icon
          className="size-control-icon text-popover-foreground"
          name="check"
        />
      </MenuPrimitive.CheckboxItemIndicator>
    </MenuPrimitive.CheckboxItem>
  );
};

const MenuRadioGroup = ({
  className,
  ...props
}: Styled<MenuRadioGroupProps>) => (
  <MenuPrimitive.RadioGroup
    {...props}
    className={cn("gap-joined", className)}
  />
);

const MenuRadioItem = ({
  children,
  className,
  ...props
}: Styled<MenuRadioItemPrimitiveProps>) => {
  const row = scoped(cn(rowClassName, className), children, iconClassName);

  return (
    <MenuPrimitive.RadioItem
      {...props}
      className={({ checked }) => choiceClassName(checked, row.className)}
    >
      {row.children}
      <MenuPrimitive.RadioItemIndicator className="ms-auto">
        <Icon
          className="size-control-icon text-popover-foreground"
          name="check"
        />
      </MenuPrimitive.RadioItemIndicator>
    </MenuPrimitive.RadioItem>
  );
};

const MenuSubTrigger = ({
  children,
  className,
  ...props
}: Styled<MenuTriggerProps>) => (
  <MenuPrimitive.SubmenuTrigger
    {...props}
    {...scoped(
      cn(rowClassName, className),
      <>
        {children}
        <View className="ms-auto">
          <Icon
            className="text-muted-foreground rtl:rotate-180"
            name="chevron-right"
          />
        </View>
      </>,
      iconClassName
    )}
  />
);

const MenuSeparator = ({ className, ...props }: Styled<MenuSeparatorProps>) => (
  <View {...props} className={cn("-mx-1 my-1", className)}>
    <Separator />
  </View>
);

/** A quiet note at the end of a row, such as a count. */
const MenuShortcut = ({ className, ...props }: TextProps) => (
  <Text
    {...props}
    className={cn("ms-auto text-metadata text-muted-foreground", className)}
  />
);

export {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuLinkItem,
  MenuPopup,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
};

export type { MenuItemProps, MenuLinkItemProps, MenuPopupProps };
