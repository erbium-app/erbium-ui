import type { Editor, Range } from "@tiptap/core";

type EditorSlashAction = "paragraph" | "heading1" | "heading2" | "heading3";

const headingLevels = {
  heading1: 1,
  heading2: 2,
  heading3: 3,
} as const;

const canInsertBlock = (editor: Editor, action: EditorSlashAction) => {
  if (action === "paragraph") {
    return (
      editor.isActive("paragraph") || (editor.can().setParagraph?.() ?? false)
    );
  }

  return editor.can().setHeading?.({ level: headingLevels[action] }) ?? false;
};

const insertBlock = (
  editor: Editor,
  range: Range,
  action: EditorSlashAction
) => {
  const change = editor.chain().focus().deleteRange(range);

  if (action !== "paragraph") {
    return change.setHeading({ level: headingLevels[action] }).run();
  }

  return editor.isActive("paragraph")
    ? change.run()
    : change.setParagraph().run();
};

export { canInsertBlock, insertBlock };

export type { EditorSlashAction };
