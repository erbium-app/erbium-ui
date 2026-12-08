import { Toolbar } from "@base-ui/react/toolbar";

import {
  EditorBlockMenuHandle,
  EditorBlockMenuItem,
  EditorBlockMenuRoot,
  EditorBlockMenuTrigger,
} from "./block-menu/parts";
import { EditorBubbleMenuRoot } from "./bubble-menu/parts";
import {
  EditorLinkForm,
  EditorLinkInput,
  EditorLinkPopup,
  EditorLinkPortal,
  EditorLinkPositioner,
  EditorLinkRemove,
  EditorLinkRoot,
  EditorLinkTrigger,
} from "./link/parts";
import { EditorRoot, EditorRootContent } from "./parts";
import {
  EditorSlashMenuItem,
  EditorSlashMenuList,
  EditorSlashMenuPopup,
  EditorSlashMenuRoot,
} from "./slash-menu/parts";
import { EditorToolbarCommand } from "./toolbar/parts";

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

export type { EditorBubbleMenuRootProps } from "./bubble-menu/parts";

export type {
  EditorToolbarCommandAction,
  EditorToolbarCommandProps,
} from "./toolbar/parts";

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
} from "./link/parts";

export type { EditorSlashAction } from "./slash-menu/actions";

export type {
  EditorSlashItem,
  EditorSlashMenuItemProps,
  EditorSlashMenuItemState,
  EditorSlashMenuListProps,
  EditorSlashMenuPopupProps,
  EditorSlashMenuRootProps,
} from "./slash-menu/parts";

export type { EditorBlockAction } from "./block-menu/core";

export type {
  EditorBlockMenuHandleProps,
  EditorBlockMenuItemProps,
  EditorBlockMenuRootProps,
  EditorBlockMenuTriggerProps,
} from "./block-menu/parts";
