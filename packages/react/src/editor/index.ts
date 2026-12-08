import { Toolbar } from "@base-ui/react/toolbar";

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
