import { Editor } from "@tiptap/core";
import { describe, expect, it } from "vite-plus/test";

import { canRunEditorCommand, runEditorCommand } from "#editor/core";
import { createBlockEditorExtensions } from "#editor/presets/block";

import { insertEditorBlock } from "./core";

const createEditor = (content: string) =>
  new Editor({ content, extensions: createBlockEditorExtensions() });

describe("block insertion", () => {
  it("appends after the whole list and keeps the original intact on undo", () => {
    const content = "<ul><li><p>First</p></li><li><p>Last</p></li></ul>";
    const editor = createEditor(content);
    const command = insertEditorBlock("heading2");

    try {
      expect(canRunEditorCommand(editor, command)).toBeTruthy();
      expect(editor.getHTML()).toBe(content);

      runEditorCommand(editor, command, editor.chain());

      expect(editor.getHTML()).toBe(`${content}<h2></h2>`);
      expect(editor.state.selection.$from.parent.type.name).toBe("heading");

      editor.commands.undo();

      expect(editor.getHTML()).toBe(content);
    } finally {
      editor.destroy();
    }
  });

  it("reuses the empty block and places the caret inside a new task", () => {
    const editor = createEditor("<p></p>");

    try {
      runEditorCommand(editor, insertEditorBlock("taskList"), editor.chain());

      expect(editor.state.doc.childCount).toBe(1);
      expect(editor.isActive("taskItem")).toBeTruthy();
      expect(editor.state.selection.$from.parent.type.name).toBe("paragraph");
    } finally {
      editor.destroy();
    }
  });

  it("leaves a place to type after a final divider", () => {
    const editor = createEditor("<p>Text</p>");

    try {
      runEditorCommand(
        editor,
        insertEditorBlock("horizontalRule"),
        editor.chain()
      );

      expect(editor.getHTML()).toBe("<p>Text</p><hr><p></p>");
      expect(editor.state.selection.from).toBe(
        editor.state.doc.content.size - 1
      );
    } finally {
      editor.destroy();
    }
  });
});
