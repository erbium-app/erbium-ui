import { useEditorState } from "@tiptap/react";

import { useEditorInstance } from "./context";
import { canRunEditorCommand } from "./core";
import type { EditorCommand } from "./core";

/** The editor instance with whether the command is active and can run, updated per change. */
const useEditorCommand = (command: EditorCommand) => {
  const editor = useEditorInstance();

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      active: current !== null && command.isActive?.(current) === true,
      enabled: canRunEditorCommand(current, command),
    }),
  });

  return {
    editor,
    active: state?.active === true,
    enabled: state?.enabled === true,
  };
};

export { useEditorCommand };
