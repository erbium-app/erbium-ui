import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vite-plus/test";

import { canRunEditorCommand, runEditorCommand } from "#editor/core";
import { createBlockEditorExtensions } from "#editor/presets/block";

import { turnIntoEditorBlock } from "./convert";
import { selectionType } from "./range";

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

  it("restores a backward selection across a partial list, text and quote", () => {
    const original =
      "<ul><li><p>A</p></li><li><p>BC</p></li></ul><p>M</p><blockquote><p>DE</p><p>F</p></blockquote>";

    const editor = createEditor(original);

    try {
      editor.view.dispatch(
        editor.state.tr.setSelection(
          TextSelection.create(editor.state.doc, 19, 9)
        )
      );

      expect(selectionType(editor.state.selection)).toBe("mixed");

      runEditorCommand(editor, turnIntoEditorBlock("heading2"), editor.chain());

      expect(editor.getHTML()).toBe(
        "<ul><li><p>A</p></li></ul><h2>BC</h2><h2>M</h2><h2>DE</h2><blockquote><p>F</p></blockquote>"
      );

      const { selection, doc } = editor.state;

      expect(selection.anchor).toBeGreaterThan(selection.head);
      expect(doc.textBetween(selection.from, selection.to, "/")).toBe("C/M/D");

      editor.commands.undo();

      expect(editor.getHTML()).toBe(original);
    } finally {
      editor.destroy();
    }
  });

  it("ignores the first caret position of a following list", () => {
    const editor = createEditor("<p>A</p><ul><li><p>B</p></li></ul>");

    try {
      editor.commands.setTextSelection({ from: 1, to: 6 });

      expect(selectionType(editor.state.selection)).toBe("paragraph");

      runEditorCommand(editor, turnIntoEditorBlock("heading3"), editor.chain());

      expect(editor.getHTML()).toBe("<h3>A</h3><ul><li><p>B</p></li></ul>");
      expect(editor.state.selection.to).toBe(2);
    } finally {
      editor.destroy();
    }
  });

  it("keeps checked tasks checked when merging mixed blocks into a task list", () => {
    const editor = createEditor(
      '<p>A</p><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>B</p></li></ul>'
    );

    try {
      editor.commands.setTextSelection({ from: 1, to: 7 });
      runEditorCommand(editor, turnIntoEditorBlock("taskList"), editor.chain());
      const { doc } = editor.state;

      expect(doc.childCount).toBe(1);
      expect(doc.child(0).child(0).attrs.checked).toBeFalsy();
      expect(doc.child(0).child(1).attrs.checked).toBeTruthy();
    } finally {
      editor.destroy();
    }
  });

  it("splits a nested list around one marked item without losing children", () => {
    const children = "<p>second</p><ul><li><p>child</p></li></ul>";
    const prefix = "<ul><li><p>P</p><ol><li><p>A</p></li>";
    const suffix = "<li><p>C</p></li></ol></li></ul>";
    const item = `<li><p><strong>B</strong></p>${children}</li>`;
    const original = prefix + item + suffix;
    const editor = createEditor(original);

    try {
      editor.commands.setTextSelection({ from: 13, to: 14 });

      expect(selectionType(editor.state.selection)).toBe("orderedList");

      runEditorCommand(
        editor,
        turnIntoEditorBlock("bulletList"),
        editor.chain()
      );

      expect(editor.getHTML()).toBe(
        `${prefix}</ol><ul>${item}</ul><ol start="3">${suffix}`
      );

      const { doc, selection } = editor.state;

      expect(doc.textBetween(selection.from, selection.to)).toBe("B");

      editor.commands.undo();

      expect(editor.getHTML()).toBe(original);
    } finally {
      editor.destroy();
    }
  });

  it("converts a list inside a quote but refuses a range crossing depths", () => {
    const editor = createEditor(
      "<blockquote><p>P</p><ul><li><p>A</p></li></ul></blockquote>"
    );

    try {
      editor.commands.setTextSelection({ from: 2, to: 8 });
      const command = turnIntoEditorBlock("heading2");

      expect(canRunEditorCommand(editor, command)).toBeFalsy();
      expect(editor.can().undo()).toBeFalsy();

      editor.commands.setTextSelection(7);
      runEditorCommand(editor, command, editor.chain());

      expect(editor.getHTML()).toBe(
        "<blockquote><p>P</p><h2>A</h2></blockquote>"
      );
    } finally {
      editor.destroy();
    }
  });

  it.each([
    "<p><strong>bold</strong></p>",
    "<ul><li><p>A</p><ul><li><p>B</p></li></ul></li></ul>",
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
