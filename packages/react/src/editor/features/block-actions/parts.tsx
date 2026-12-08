import { Menu } from "@base-ui/react/menu";
import { useEditorState } from "@tiptap/react";

import { useEditorInstance } from "../../context";
import { canApplyBlockAction, createBlockActionTransaction } from "./actions";
import type { EditorBlockAction as BlockAction } from "./actions";

interface EditorBlockActionProps extends Menu.Item.Props {
  action: BlockAction;
}

const EditorBlockAction = ({
  action,
  disabled,
  onClick,
  ...props
}: EditorBlockActionProps) => {
  const editor = useEditorInstance();

  const available = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current?.isEditable === true &&
      !current.isDestroyed &&
      canApplyBlockAction(current.state, action),
  });

  const blocked = disabled === true || available !== true;

  return (
    <Menu.Item
      {...props}
      disabled={blocked}
      onClick={(event) => {
        onClick?.(event);

        if (
          event.defaultPrevented ||
          blocked ||
          editor?.isEditable !== true ||
          editor.isDestroyed
        ) {
          return;
        }

        const transaction = createBlockActionTransaction(editor.state, action);

        if (transaction) {
          editor.view.dispatch(transaction);
          editor.commands.focus();
        }
      }}
    />
  );
};

export { EditorBlockAction };

export type { EditorBlockActionProps };
