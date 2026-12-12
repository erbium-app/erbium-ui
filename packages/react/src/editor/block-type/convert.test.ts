import { Editor } from "@tiptap/core";
import { describe, expect, it } from "vite-plus/test";

import { canRunEditorCommand, runEditorCommand } from "#editor/core";
import { createBlockEditorExtensions } from "#editor/presets/block";

import { turnIntoEditorBlock } from "./convert";

const createEditor = (content: string) =>
  new Editor({ content, extensions: createBlockEditorExtensions() });

describe("Turn into", () => {
  it("preserves marks and selection through conversion and undo", () => {
    const original = "<p>A <strong>title</strong></p>";
    const editor = createEditor(original);

    try {
      editor.commands.setTextSelection({ from: 3, to: 8 });
      runEditorCommand(
        editor,
        turnIntoEditorBlock("blockquote"),
        editor.chain()
      );
      expect(editor.getHTML()).toBe(`<blockquote>${original}</blockquote>`);
      expect(
        editor.state.doc.textBetween(
          editor.state.selection.from,
          editor.state.selection.to
        )
      ).toBe("title");
      editor.commands.undo();
      expect(editor.getHTML()).toBe(original);
      editor.commands.redo();
      expect(editor.getHTML()).toBe(`<blockquote>${original}</blockquote>`);
    } finally {
      editor.destroy();
    }
  });

  it("splits an ordered list around one item and retains numbering", () => {
    const editor = createEditor(
      '<ol start="4"><li><p>A</p></li><li><p>B</p></li><li><p>C</p></li></ol>'
    );

    try {
      editor.commands.setTextSelection(8);
      runEditorCommand(editor, turnIntoEditorBlock("heading2"), editor.chain());
      expect(editor.getHTML()).toBe(
        '<ol start="4"><li><p>A</p></li></ol><h2>B</h2><ol start="6"><li><p>C</p></li></ol>'
      );
      expect(editor.state.selection.$from.parent.textContent).toBe("B");
    } finally {
      editor.destroy();
    }
  });

  it("converts a grip selection as a whole", () => {
    const editor = createEditor("<ul><li><p>A</p></li><li><p>B</p></li></ul>");

    try {
      editor.commands.setNodeSelection(0);
      runEditorCommand(
        editor,
        turnIntoEditorBlock("paragraph"),
        editor.chain()
      );
      expect(editor.getHTML()).toBe("<p>A</p><p>B</p>");
    } finally {
      editor.destroy();
    }
  });

  it("excludes a paragraph touched only at its start", () => {
    const editor = createEditor("<p>A</p><p>B</p><p>C</p>");

    try {
      editor.commands.setTextSelection({ from: 1, to: 7 });
      runEditorCommand(
        editor,
        turnIntoEditorBlock("bulletList"),
        editor.chain()
      );
      expect(editor.getHTML()).toBe(
        "<ul><li><p>A</p></li><li><p>B</p></li></ul><p>C</p>"
      );
    } finally {
      editor.destroy();
    }
  });

  it.each([
    "<p><strong>bold</strong></p>",
    "<ul><li><p>A</p><ul><li><p>B</p></li></ul></li></ul>",
    '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>done</p></li></ul>',
  ])("rejects lossy conversion of %s to code", (original) => {
    const editor = createEditor(original);
    const command = turnIntoEditorBlock("codeBlock");

    try {
      const { doc } = editor.state;
      expect(canRunEditorCommand(editor, command)).toBeFalsy();
      expect(runEditorCommand(editor, command)).toBeFalsy();
      expect(editor.state.doc).toBe(doc);
      expect(editor.can().undo()).toBeFalsy();
    } finally {
      editor.destroy();
    }
  });
});
