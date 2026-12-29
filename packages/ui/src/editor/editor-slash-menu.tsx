import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import {
  EditorSlashMenu as EditorSlashMenuPrimitive,
  useEditorSuggestionQuery,
} from "@erbium-ui/react/editor";
import type {
  EditorSlashMenuItemProps,
  EditorSlashMenuListProps,
  EditorSlashMenuPopupProps,
  EditorSlashMenuRootProps,
} from "@erbium-ui/react/editor";

import { editorMenuPopupClassName } from "#classes/editor";
import { menuItemClassName } from "#classes/menu";
import { useSearchHighlight } from "#hooks/use-search-highlight";
import { cn } from "#lib/utils";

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
    className={cn(editorMenuPopupClassName, className)}
    {...props}
  />
);

const EditorSlashMenuList = ({
  className,
  ref,
  ...props
}: EditorSlashMenuListProps) => (
  <EditorSlashMenuPrimitive.List
    ref={useMergedRefs(
      ref,
      useSearchHighlight(useEditorSuggestionQuery(), { phrase: true })
    )}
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
