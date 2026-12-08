import { Toolbar } from "@base-ui/react/toolbar";

import { EditorBlockMenuItem } from "./features/block-actions/parts";
import {
  EditorBlockMenuHandle,
  EditorBlockMenuRoot,
  EditorBlockMenuTrigger,
} from "./features/block-drag/parts";
import {
  EditorLinkForm,
  EditorLinkInput,
  EditorLinkPopup,
  EditorLinkPortal,
  EditorLinkPositioner,
  EditorLinkRemove,
  EditorLinkRoot,
  EditorLinkTrigger,
} from "./features/link/parts";
import {
  EditorSlashMenuItem,
  EditorSlashMenuList,
  EditorSlashMenuPopup,
  EditorSlashMenuRoot,
} from "./features/slash-menu/parts";
import {
  EditorBubbleMenuRoot,
  EditorToolbarCommand,
} from "./features/toolbar/parts";
import { EditorRoot, EditorRootContent } from "./parts";

/** The editor instance and its editing surface. */
const Editor = {
  Content: EditorRootContent,
  Root: EditorRoot,
};

/** A static Base UI toolbar with mark commands. */
const EditorToolbar = {
  Command: EditorToolbarCommand,
  Group: Toolbar.Group,
  Root: Toolbar.Root,
  Separator: Toolbar.Separator,
};

/** A floating toolbar at the selection. Fill it with `EditorToolbar` parts. */
const EditorBubbleMenu = {
  Root: EditorBubbleMenuRoot,
};

/** A link form for the selection or the link around a caret. */
const EditorLink = {
  Form: EditorLinkForm,
  Input: EditorLinkInput,
  Popup: EditorLinkPopup,
  Portal: EditorLinkPortal,
  Positioner: EditorLinkPositioner,
  Remove: EditorLinkRemove,
  Root: EditorLinkRoot,
  Trigger: EditorLinkTrigger,
};

/** The insert menu opened by `/`. */
const EditorSlashMenu = {
  Item: EditorSlashMenuItem,
  List: EditorSlashMenuList,
  Popup: EditorSlashMenuPopup,
  Root: EditorSlashMenuRoot,
};

/** The drag handle beside each top-level block and its action menu. */
const EditorBlockMenu = {
  Handle: EditorBlockMenuHandle,
  Item: EditorBlockMenuItem,
  Root: EditorBlockMenuRoot,
  Trigger: EditorBlockMenuTrigger,
};

export {
  Editor,
  EditorBlockMenu,
  EditorBubbleMenu,
  EditorLink,
  EditorSlashMenu,
  EditorToolbar,
};

export { useEditorInstance } from "./context";

export type {
  EditorContentProps,
  EditorRootProps,
  EditorRootState,
  EditorValueChangeDetails,
} from "./parts";

export type {
  EditorBubbleMenuRootProps,
  EditorToolbarCommandAction,
  EditorToolbarCommandProps,
} from "./features/toolbar/parts";

export type {
  EditorLinkFormProps,
  EditorLinkFormState,
  EditorLinkInputProps,
  EditorLinkPopupProps,
  EditorLinkPortalProps,
  EditorLinkPositionerProps,
  EditorLinkRemoveProps,
  EditorLinkRootProps,
  EditorLinkTriggerProps,
} from "./features/link/parts";

export type { EditorSlashAction } from "./features/slash-menu/actions";

export type {
  EditorSlashItem,
  EditorSlashMenuItemProps,
  EditorSlashMenuItemState,
  EditorSlashMenuListProps,
  EditorSlashMenuPopupProps,
  EditorSlashMenuRootProps,
} from "./features/slash-menu/parts";

export type { EditorBlockAction } from "./features/block-actions/actions";

export type { EditorBlockMenuItemProps } from "./features/block-actions/parts";

export type {
  EditorBlockMenuHandleProps,
  EditorBlockMenuRootProps,
  EditorBlockMenuTriggerProps,
} from "./features/block-drag/parts";
