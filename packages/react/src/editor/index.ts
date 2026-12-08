import { Toolbar } from "@base-ui/react/toolbar";

import { EditorBlockAction } from "./features/block-actions/parts";
import {
  EditorBlockHandle,
  EditorBlockMenu,
  EditorBlockMenuTrigger,
} from "./features/block-drag/parts";
import {
  EditorLink,
  EditorLinkForm,
  EditorLinkInput,
  EditorLinkPopup,
  EditorLinkRemove,
  EditorLinkTrigger,
} from "./features/link/parts";
import {
  EditorSlashMenu,
  EditorSlashMenuItem,
  EditorSlashMenuPopup,
} from "./features/slash-menu/parts";
import {
  EditorCommand,
  EditorRoot,
  EditorSelectionToolbar,
  EditorSurface,
} from "./parts";

const Editor = {
  BlockAction: EditorBlockAction,
  BlockHandle: EditorBlockHandle,
  BlockMenu: EditorBlockMenu,
  BlockMenuTrigger: EditorBlockMenuTrigger,
  Command: EditorCommand,
  Content: EditorSurface,
  Link: EditorLink,
  LinkForm: EditorLinkForm,
  LinkInput: EditorLinkInput,
  LinkPopup: EditorLinkPopup,
  LinkRemove: EditorLinkRemove,
  LinkTrigger: EditorLinkTrigger,
  Root: EditorRoot,
  SelectionToolbar: EditorSelectionToolbar,
  SlashMenu: EditorSlashMenu,
  SlashMenuItem: EditorSlashMenuItem,
  SlashMenuPopup: EditorSlashMenuPopup,
  Toolbar: Toolbar.Root,
};

export { Editor };

export { useEditorInstance } from "./context";

export type {
  EditorCommandProps,
  EditorContentProps,
  EditorRootProps,
  EditorSelectionToolbarProps,
} from "./parts";

export type { EditorSlashAction } from "./features/slash-menu/actions";

export type {
  EditorSlashItem,
  EditorSlashMenuItemProps,
  EditorSlashMenuPopupProps,
  EditorSlashMenuProps,
} from "./features/slash-menu/parts";

export type {
  EditorLinkFormProps,
  EditorLinkInputProps,
  EditorLinkPopupProps,
  EditorLinkProps,
  EditorLinkRemoveProps,
  EditorLinkTriggerProps,
} from "./features/link/parts";

export type { EditorBlockAction } from "./features/block-actions/actions";

export type { EditorBlockActionProps } from "./features/block-actions/parts";

export type {
  EditorBlockHandleProps,
  EditorBlockMenuProps,
  EditorBlockMenuTriggerProps,
} from "./features/block-drag/parts";
