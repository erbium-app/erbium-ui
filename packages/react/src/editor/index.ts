import { Toolbar } from "@base-ui/react/toolbar";

import { EditorSlashMenu } from "./features/slash-menu/parts";
import {
  EditorCommand,
  EditorRoot,
  EditorSelectionToolbar,
  EditorSurface,
} from "./parts";

const Editor = {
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
