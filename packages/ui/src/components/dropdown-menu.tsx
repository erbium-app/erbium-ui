import { Menu as MenuPrimitive } from "@base-ui/react/menu";

import { cn } from "../lib/utils";
import { MenuPopup, MenuSearchProvider } from "./menu";
import type { MenuPopupProps } from "./menu";

/* A menu opened from a button. Its rows are the shared parts in `menu.tsx`. */

const DropdownMenu = ({
  searchable = false,
  ...props
}: MenuPrimitive.Root.Props & {
  /** Filter the actions with a search field. */
  searchable?: boolean;
}) => {
  const menu = <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />;

  return searchable ? <MenuSearchProvider>{menu}</MenuSearchProvider> : menu;
};

const DropdownMenuTrigger = ({
  className,
  ...props
}: MenuPrimitive.Trigger.Props) => (
  <MenuPrimitive.Trigger
    data-slot="dropdown-menu-trigger"
    className={cn("group/disclosure", className)}
    {...props}
  />
);

const DropdownMenuContent = ({
  align = "center",
  side = "bottom",
  sideOffset = 4,
  ...props
}: MenuPopupProps) => (
  <MenuPopup
    data-slot="dropdown-menu-content"
    align={align}
    side={side}
    sideOffset={sideOffset}
    {...props}
  />
);

export { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger };
