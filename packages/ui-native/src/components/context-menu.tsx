import { ContextMenu as ContextMenuPrimitive } from "@erbium-ui/react-native/context-menu";

import { MenuPopup } from "./menu";
import type { MenuPopupProps } from "./menu";

/* A menu opened by a long press. Its rows are the parts in `menu.tsx`. */

const ContextMenu = ContextMenuPrimitive.Root;
const ContextMenuTrigger = ContextMenuPrimitive.Trigger;

const ContextMenuContent = ({
  align = "start",
  side = "bottom",
  sideOffset = 4,
  ...props
}: MenuPopupProps) => (
  <MenuPopup align={align} side={side} sideOffset={sideOffset} {...props} />
);

export { ContextMenu, ContextMenuContent, ContextMenuTrigger };
