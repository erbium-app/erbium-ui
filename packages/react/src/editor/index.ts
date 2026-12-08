import { Toolbar } from "@base-ui/react/toolbar";

import { EditorBlockAction } from "./features/block-actions/parts";
import {
  EditorBlockDragHandle,
  EditorBlockDragMenu,
} from "./features/block-drag/parts";
import { EditorSlashMenu } from "./features/slash-menu/parts";
import {
  EditorCommand,
  EditorRoot,
  EditorSelectionToolbar,
  EditorSurface,
} from "./parts";

const Editor = {
  BlockAction: EditorBlockAction,
  BlockDragHandle: EditorBlockDragHandle,
  BlockDragMenu: EditorBlockDragMenu,
  Command: EditorCommand,
  Content: EditorSurface,
  Root: EditorRoot,
  SelectionToolbar: EditorSelectionToolbar,
  SlashMenu: EditorSlashMenu,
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
  EditorSlashMenuProps,
} from "./features/slash-menu/parts";

export type { EditorBlockAction } from "./features/block-actions/actions";

export type { EditorBlockActionProps } from "./features/block-actions/parts";

export type {
  EditorBlockDragHandleProps,
  EditorBlockDragMenuProps,
} from "./features/block-drag/parts";
