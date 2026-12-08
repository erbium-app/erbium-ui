import { Toolbar } from "@base-ui/react/toolbar";
import { useEditorState } from "@tiptap/react";

import { useEditorInstance } from "../context";

const commandMarks = {
  toggleBold: "bold",
  toggleItalic: "italic",
  toggleUnderline: "underline",
  toggleStrike: "strike",
  toggleCode: "code",
  toggleHighlight: "highlight",
} as const;

type EditorToolbarCommandAction = keyof typeof commandMarks;

interface EditorToolbarCommandProps extends Toolbar.Button.Props {
  action: EditorToolbarCommandAction;
}

/** A toolbar button that toggles a mark. Pressed while the mark is active. */
const EditorToolbarCommand = ({
  action,
  disabled,
  onClick,
  onMouseDown,
  ...props
}: EditorToolbarCommandProps) => {
  const editor = useEditorInstance();

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const editable =
        current !== null && current.isEditable && !current.isDestroyed;

      return {
        active: current?.isActive(commandMarks[action]) ?? false,
        enabled: editable && (current.can()[action]?.() ?? false),
      };
    },
  });

  const blocked = disabled === true || state?.enabled !== true;

  return (
    <Toolbar.Button
      {...props}
      aria-pressed={state?.active === true}
      data-pressed={state?.active === true ? "" : undefined}
      disabled={blocked}
      onClick={(event) => {
        onClick?.(event);

        if (
          !event.defaultPrevented &&
          !blocked &&
          editor?.isEditable === true &&
          !editor.isDestroyed
        ) {
          const button = event.currentTarget;

          if (button.ownerDocument.activeElement === button) {
            editor.commands[action]?.();
          } else {
            editor.chain().focus()[action]?.().run();
          }
        }
      }}
      onMouseDown={(event) => {
        onMouseDown?.(event);

        if (event.button === 0 && !blocked) {
          event.preventDefault();
        }
      }}
      type="button"
    />
  );
};

export { EditorToolbarCommand };

export type { EditorToolbarCommandAction, EditorToolbarCommandProps };
