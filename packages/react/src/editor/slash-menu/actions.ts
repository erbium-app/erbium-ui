import type { ChainedCommands, Editor, Range } from "@tiptap/core";

const blockCommands = {
  paragraph: "setParagraph",
  bulletList: "toggleBulletList",
  orderedList: "toggleOrderedList",
  taskList: "toggleTaskList",
  blockquote: "setBlockquote",
  codeBlock: "setCodeBlock",
  horizontalRule: "setHorizontalRule",
} as const;

const headingLevels = {
  heading1: 1,
  heading2: 2,
  heading3: 3,
} as const;

type EditorSlashAction =
  | keyof typeof blockCommands
  | keyof typeof headingLevels;

const isHeading = (
  action: EditorSlashAction
): action is keyof typeof headingLevels => Object.hasOwn(headingLevels, action);

const setBlock = (
  editor: Editor,
  chain: ChainedCommands,
  action: EditorSlashAction
) => {
  if (isHeading(action)) {
    return chain.setHeading?.({ level: headingLevels[action] });
  }

  if (action !== "horizontalRule" && editor.isActive(action)) {
    return chain;
  }

  return chain[blockCommands[action]]?.();
};

const canInsertBlock = (editor: Editor, action: EditorSlashAction) =>
  setBlock(editor, editor.can().chain(), action)?.run();

const insertBlock = (
  editor: Editor,
  range: Range,
  action: EditorSlashAction
) => {
  if (!editor.isEditable || !canInsertBlock(editor, action)) {
    return;
  }

  const change = editor.chain().focus().deleteRange(range);
  setBlock(editor, change, action)?.run();
};

export { canInsertBlock, insertBlock };

export type { EditorSlashAction };
