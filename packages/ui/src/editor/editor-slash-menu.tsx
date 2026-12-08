import { EditorSlashMenu as EditorSlashMenuPrimitive } from "@erbium-ui/react/editor";
import type {
  EditorSlashMenuItemProps,
  EditorSlashMenuListProps,
  EditorSlashMenuPopupProps,
  EditorSlashMenuRootProps,
} from "@erbium-ui/react/editor";

import { cn } from "../lib/utils";

const EditorSlashMenu = (props: EditorSlashMenuRootProps) => (
  <EditorSlashMenuPrimitive.Root {...props} />
);

/** The insert menu's popup at the slash. */
const EditorSlashMenuPopup = ({
  className,
  ...props
}: EditorSlashMenuPopupProps) => (
  <EditorSlashMenuPrimitive.Popup
    data-slot="editor-slash-menu-popup"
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
    className={cn(
      "flex w-full cursor-pointer items-center gap-related rounded-md px-2 py-1 text-start text-control hover:bg-accent data-highlighted:bg-accent",
      className
    )}
    {...props}
  />
);

export {
  EditorSlashMenu,
  EditorSlashMenuItem,
  EditorSlashMenuList,
  EditorSlashMenuPopup,
};
