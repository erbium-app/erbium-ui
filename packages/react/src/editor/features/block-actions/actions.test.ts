import { Editor } from "@tiptap/core";
import { describe, expect, it } from "vite-plus/test";

import { createBlockEditorExtensions } from "../../presets/block";
import { canApplyBlockAction, createBlockActionTransaction } from "./actions";
import type { EditorBlockAction } from "./actions";

const createEditor = (content: string) =>
  new Editor({ content, extensions: createBlockEditorExtensions() });

const apply = (editor: Editor, action: EditorBlockAction) => {
  const transaction = createBlockActionTransaction(editor.state, action);

  if (!transaction) {
    throw new Error(`Action is unavailable: ${action}`);
  }

  editor.view.dispatch(transaction);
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
      expect(canApplyBlockAction(editor.state, "moveUp")).toBeFalsy();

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
      expect(canApplyBlockAction(editor.state, "delete")).toBeTruthy();
      apply(editor, "delete");
      expect(editor.getHTML()).toBe("<h2>Second</h2>");
      expect(canApplyBlockAction(editor.state, "moveDown")).toBeFalsy();

      apply(editor, "delete");

      expect(editor.getHTML()).toBe("<p></p>");
      expect(editor.state.selection.from).toBe(1);
    } finally {
      editor.destroy();
    }
  });

  it("leaves selections spanning multiple blocks to the normal editing commands", () => {
    const editor = createEditor("<p>First</p><p>Second</p>");

    try {
      editor.commands.setTextSelection({ from: 1, to: 9 });

      expect(canApplyBlockAction(editor.state, "delete")).toBeFalsy();
      expect(
        createBlockActionTransaction(editor.state, "duplicate")
      ).toBeNull();
      expect(editor.getHTML()).toBe("<p>First</p><p>Second</p>");
    } finally {
      editor.destroy();
    }
  });
});
