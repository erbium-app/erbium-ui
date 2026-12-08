import { EditorSlashMenu as EditorSlashMenuPrimitive } from "@erbium-ui/react/editor";
import type {
  EditorSlashMenuItemProps,
  EditorSlashMenuListProps,
  EditorSlashMenuPopupProps,
  EditorSlashMenuRootProps,
} from "@erbium-ui/react/editor";

import { menuItemClassName } from "../classes/menu";
import { cn } from "../lib/utils";

const EditorSlashMenu = (props: EditorSlashMenuRootProps) => (
  <EditorSlashMenuPrimitive.Root {...props} />
);

/** The insert menu's popup at the slash. Options are styled as menu items. */
const EditorSlashMenuPopup = ({
  className,
  ...props
}: EditorSlashMenuPopupProps) => (
  <EditorSlashMenuPrimitive.Popup
    data-slot="editor-slash-menu-popup"
    data-not-typeset=""
    className={cn(
      "relative z-50 max-h-60 min-w-44 overflow-y-auto overscroll-contain rounded-lg surface-overlay p-1 text-foreground",
      className
    )}
    {...props}
  />
);

const EditorSlashMenuList = ({
  className,
  ...props
}: EditorSlashMenuListProps) => (
  <EditorSlashMenuPrimitive.List
    data-slot="editor-slash-menu-list"
    className={cn("flex flex-col", className)}
    {...props}
  />
);

const EditorSlashMenuItem = ({
  className,
  ...props
}: EditorSlashMenuItemProps) => (
  <EditorSlashMenuPrimitive.Item
    data-slot="editor-slash-menu-item"
    className={cn(menuItemClassName, "w-full text-start", className)}
    {...props}
  />
);

export {
  EditorSlashMenu,
  EditorSlashMenuItem,
  EditorSlashMenuList,
  EditorSlashMenuPopup,
};
