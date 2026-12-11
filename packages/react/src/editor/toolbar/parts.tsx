import { Toolbar } from "@base-ui/react/toolbar";

import { runEditorCommand } from "#editor/core";
import type { EditorCommand } from "#editor/core";
import { useEditorCommand } from "#editor/use-editor-command";
import { dataFlag } from "#internal/dom";

interface EditorToolbarButtonProps extends Toolbar.Button.Props {
  /** The command the button runs, such as `editorCommands.bold`. */
  command: EditorCommand;
}

/**
 * A Base UI toolbar button that runs a command. Disabled while the command cannot run, and
 * pressed while it is active when the command reports that.
 */
const EditorToolbarButton = ({
  command,
  disabled,
  onClick,
  onMouseDown,
  ...props
}: EditorToolbarButtonProps) => {
  const { editor, active, enabled } = useEditorCommand(command);
  const blocked = disabled === true || !enabled;

  return (
    <Toolbar.Button
      {...props}
      aria-pressed={command.isActive ? active : undefined}
      data-pressed={dataFlag(active)}
      disabled={blocked}
      onClick={(event) => {
        onClick?.(event);

        if (event.defaultPrevented || blocked || editor === null) {
          return;
        }

        const button = event.currentTarget;

        // A keyboard press keeps focus in the toolbar; a pointer press returns to the text.
        runEditorCommand(
          editor,
          command,
          button.ownerDocument.activeElement === button
            ? editor.chain()
            : undefined
        );
      }}
      onMouseDown={(event) => {
        onMouseDown?.(event);

        // Keep the text selection while the pointer presses the button.
        if (event.button === 0 && !blocked) {
          event.preventDefault();
        }
      }}
      type="button"
    />
  );
};

export { EditorToolbarButton };

export type { EditorToolbarButtonProps };
