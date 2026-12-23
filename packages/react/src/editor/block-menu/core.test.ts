import { Editor } from "@tiptap/core";
import { describe, expect, it } from "vite-plus/test";

import {
  canRunEditorCommand,
  editorCommands,
  runEditorCommand,
} from "#editor/core";
import type { EditorCommand } from "#editor/core";
import { createBlockEditorExtensions } from "#editor/presets/block";

import type { EditorBlockAction } from "./core";

const createEditor = (content: string) =>
  new Editor({ content, extensions: createBlockEditorExtensions() });

const commands = {
  duplicate: editorCommands.duplicateBlock,
  delete: editorCommands.deleteBlock,
  moveUp: editorCommands.moveBlockUp,
  moveDown: editorCommands.moveBlockDown,
} satisfies Record<EditorBlockAction, EditorCommand>;

const canApply = (editor: Editor, action: EditorBlockAction) =>
  canRunEditorCommand(editor, commands[action]);

const apply = (editor: Editor, action: EditorBlockAction) => {
  if (!runEditorCommand(editor, commands[action], editor.chain())) {
    throw new Error(`Action is unavailable: ${action}`);
  }
};

describe("block actions", () => {
  it("duplicates the selected heading as a block and places the caret in the copy", () => {
    const editor = createEditor("<h2>First</h2><p>Second</p>");

    try {
      editor.commands.setTextSelection(3);
      apply(editor, "duplicate");

      expect(editor.getHTML()).toBe(
        "<h2>First</h2><h2>First</h2><p>Second</p>"
      );
      expect(editor.state.selection.from).toBe(10);

      editor.commands.undo();

      expect(editor.getHTML()).toBe("<h2>First</h2><p>Second</p>");
    } finally {
      editor.destroy();
    }
  });

  it("moves a block in both directions and preserves its selected text", () => {
    const editor = createEditor("<p>First</p><h2>Second</h2><p>Third</p>");

    try {
      editor.commands.setTextSelection({ from: 9, to: 12 });
      apply(editor, "moveUp");

      expect(editor.getHTML()).toBe("<h2>Second</h2><p>First</p><p>Third</p>");
      expect(editor.state.selection.toJSON()).toStrictEqual({
        type: "text",
        anchor: 2,
        head: 5,
      });
      expect(canApply(editor, "moveUp")).toBeFalsy();

      apply(editor, "moveDown");

      expect(editor.getHTML()).toBe("<p>First</p><h2>Second</h2><p>Third</p>");
      expect(editor.state.selection.toJSON()).toStrictEqual({
        type: "text",
        anchor: 9,
        head: 12,
      });
    } finally {
      editor.destroy();
    }
  });

  it("deletes blocks and leaves an editable paragraph after the last block", () => {
    const editor = createEditor("<p>First</p><h2>Second</h2>");

    try {
      expect(canApply(editor, "delete")).toBeTruthy();

      apply(editor, "delete");

      expect(editor.getHTML()).toBe("<h2>Second</h2>");
      expect(canApply(editor, "moveDown")).toBeFalsy();

      apply(editor, "delete");

      expect(editor.getHTML()).toBe("<p></p>");
      expect(editor.state.selection.from).toBe(1);
    } finally {
      editor.destroy();
    }
  });

  it("moves an entire list while keeping the caret inside its item", () => {
    const editor = createEditor("<p>Intro</p><ul><li><p>Item</p></li></ul>");

    try {
      editor.commands.setTextSelection(11);
      apply(editor, "moveUp");

      expect(editor.getHTML()).toBe(
        "<ul><li><p>Item</p></li></ul><p>Intro</p>"
      );
      expect(editor.state.selection.from).toBe(4);
    } finally {
      editor.destroy();
    }
  });

  it("duplicates a selected divider", () => {
    const editor = createEditor("<hr><p>Next</p>");

    try {
      editor.commands.setNodeSelection(0);
      apply(editor, "duplicate");

      expect(editor.getHTML()).toBe("<hr><hr><p>Next</p>");
      expect(editor.state.selection.toJSON()).toStrictEqual({
        type: "node",
        anchor: 1,
      });
    } finally {
      editor.destroy();
    }
  });

  it("leaves selections spanning multiple blocks to the normal editing commands", () => {
    const editor = createEditor("<p>First</p><p>Second</p>");

    try {
      editor.commands.setTextSelection({ from: 1, to: 9 });

      expect(canApply(editor, "delete")).toBeFalsy();
      expect(
        runEditorCommand(editor, commands.duplicate, editor.chain())
      ).toBeFalsy();
      expect(editor.getHTML()).toBe("<p>First</p><p>Second</p>");
    } finally {
      editor.destroy();
    }
  });
});
