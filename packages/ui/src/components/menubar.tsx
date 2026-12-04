import { Menubar as MenubarPrimitive } from "@base-ui/react/menubar";
import * as React from "react";

import { cn } from "../lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "./dropdown-menu";

/* A row of menus, like an application's File and Edit menus. Their rows are the shared parts in
   `menu.tsx`. */

const Menubar = ({ className, ...props }: MenubarPrimitive.Props) => (
  <MenubarPrimitive
    data-slot="menubar"
    className={cn(
      "flex min-h-control items-center gap-joined rounded-lg border p-0.75",
      className
    )}
    {...props}
  />
);

const MenubarMenu = ({
  ...props
}: React.ComponentProps<typeof DropdownMenu>) => (
  <DropdownMenu data-slot="menubar-menu" {...props} />
);

const MenubarTrigger = ({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuTrigger>) => (
  <DropdownMenuTrigger
    data-slot="menubar-trigger"
    className={cn(
      "flex segmented-size items-center rounded-sm px-control-inset py-0 text-control-sm outline-hidden select-none hover:bg-accent aria-expanded:bg-accent-pressed",
      className
    )}
    {...props}
  />
);

// The popup lines up with the bar's outer edge: its border and padding come to 4px.
const MenubarContent = ({
  align = "start",
  alignOffset = -4,
  ...props
}: React.ComponentProps<typeof DropdownMenuContent>) => (
  <DropdownMenuContent
    data-slot="menubar-content"
    align={align}
    alignOffset={alignOffset}
    {...props}
  />
);

export { Menubar, MenubarContent, MenubarMenu, MenubarTrigger };
