import { EditorBlockMenu as EditorBlockMenuPrimitive } from "@erbium-ui/react/editor";
import type {
  EditorBlockMenuHandleProps,
  EditorBlockMenuItemProps,
  EditorBlockMenuRootProps,
  EditorBlockMenuTriggerProps,
} from "@erbium-ui/react/editor";

import { buttonVariants } from "../classes/button";
import { menuItemClassName } from "../classes/menu";
import { MenuSearchProvider } from "../components/menu";
import { cn } from "../lib/utils";

/** The drag handle at the leading edge of the hovered block. */
const EditorBlockMenuHandle = ({
  className,
  ...props
}: EditorBlockMenuHandleProps) => (
  <EditorBlockMenuPrimitive.Handle
    className={cn("flex items-center", className)}
    {...props}
  />
);

/** The block menu. With `searchable`, a `MenuSearch` in its content filters the actions. */
const EditorBlockMenu = ({
  searchable = false,
  ...props
}: EditorBlockMenuRootProps & {
  /** Filter the actions with a search field. */
  searchable?: boolean;
}) => {
  const menu = <EditorBlockMenuPrimitive.Root {...props} />;

  return searchable ? <MenuSearchProvider>{menu}</MenuSearchProvider> : menu;
};

const grip = (
  <span aria-hidden="true" className="grid grid-cols-2 gap-joined">
    {[1, 2, 3, 4, 5, 6].map((dot) => (
      <span className="size-0.5 rounded-full bg-current" key={dot} />
    ))}
  </span>
);

/** The six-dot grip. Click for the block menu or drag to reorder. */
const EditorBlockMenuTrigger = ({
  className,
  children = grip,
  ...props
}: EditorBlockMenuTriggerProps) => (
  <EditorBlockMenuPrimitive.Trigger
    data-slot="editor-block-menu-trigger"
    // Keyboard users reach block actions from the selection-based menu.
    tabIndex={-1}
    className={cn(
      buttonVariants({ size: "icon-xs", variant: "ghost" }),
      "cursor-grab text-muted-foreground active:cursor-grabbing",
      className
    )}
    {...props}
  >
    {children}
  </EditorBlockMenuPrimitive.Trigger>
);

/** A menu item that acts on the targeted top-level block. */
const EditorBlockMenuItem = ({
  className,
  ...props
}: EditorBlockMenuItemProps) => (
  <EditorBlockMenuPrimitive.Item
    data-slot="menu-item"
    className={cn(menuItemClassName, className)}
    {...props}
  />
);

export {
  EditorBlockMenu,
  EditorBlockMenuHandle,
  EditorBlockMenuItem,
  EditorBlockMenuTrigger,
};
