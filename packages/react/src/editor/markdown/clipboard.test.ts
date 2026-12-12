import { Editor } from "@tiptap/core";
import { describe, expect, it } from "vite-plus/test";

import { createBlockEditorExtensions } from "#editor/presets/block";
import { createComposerExtensions } from "#editor/presets/composer";

const paste = (editor: Editor, text: string, plain = false) => {
  const { view } = editor;

  const slice = view.someProp("clipboardTextParser", (parse) =>
    parse(text, view.state.selection.$from, plain, view)
  );

  if (!slice) {
    throw new Error("Missing clipboard parser");
  }

  view.dispatch(view.state.tr.replaceSelection(slice));
};

describe.each([createBlockEditorExtensions, createComposerExtensions])(
  "Markdown clipboard %s",
  (preset) => {
    it("pastes structured blocks and copies Markdown", () => {
      const editor = new Editor({ extensions: preset() });

      try {
        paste(
          editor,
          "## Title\n\nSome **bold** and [link](https://example.com)\n\n- first\n- second"
        );
        expect(editor.getHTML()).toContain("<h2>Title</h2>");
        expect(editor.getHTML()).toContain("<strong>bold</strong>");
        expect(editor.getHTML()).toContain("<ul>");
        editor.commands.selectAll();

        const { text } = editor.view.serializeForClipboard(
          editor.state.selection.content()
        );

        expect(text).toContain("## Title");
        expect(text).toContain("**bold** and [link](https://example.com)");
      } finally {
        editor.destroy();
      }
    });

    it("preserves literal paste and rejects unsafe Markdown links", () => {
      const editor = new Editor({ extensions: preset() });

      try {
        paste(editor, "**plain**", true);
        paste(editor, "[unsafe](javascript:alert(1))");
        expect(editor.getText()).toBe("**plain**[unsafe](javascript:alert(1))");
        expect(editor.getHTML()).not.toContain("<a ");
      } finally {
        editor.destroy();
      }
    });

    it("keeps line breaks and pastes literally inside inline code", () => {
      const editor = new Editor({ extensions: preset() });

      try {
        paste(editor, "first\n**second**");
        expect(editor.getHTML()).toBe(
          "<p>first<br><strong>second</strong></p>"
        );
        editor.commands.setContent("<p><code>ab</code></p>");
        editor.commands.setTextSelection(2);
        paste(editor, "**plain**");
        expect(editor.getHTML()).toBe("<p><code>a**plain**b</code></p>");
      } finally {
        editor.destroy();
      }
    });

    it("keeps HTML literal and serializes just the selected text", () => {
      const editor = new Editor({ extensions: preset() });

      try {
        paste(editor, "<strong>literal</strong>");
        expect(editor.getText()).toBe("<strong>literal</strong>");
        editor.commands.setContent("<p>a <strong>small</strong> sample</p>");
        editor.commands.setTextSelection({ from: 3, to: 8 });

        const { text } = editor.view.serializeForClipboard(
          editor.state.selection.content()
        );

        expect(text).toBe("**small**");
      } finally {
        editor.destroy();
      }
    });

    it("keeps tasks, code and inline formatting", () => {
      const editor = new Editor({ extensions: preset() });

      try {
        paste(editor, "- [x] Done\n\n~~~ts\nconst x = 1\n~~~");
        expect(editor.getHTML()).toContain('data-checked="true"');
        expect(editor.getHTML()).toContain("language-ts");
        editor.commands.setContent("<p>hi there</p>");
        editor.commands.setTextSelection(4);
        paste(editor, "*you* ");
        expect(editor.getHTML()).toBe("<p>hi <em>you</em> there</p>");
      } finally {
        editor.destroy();
      }
    });
  }
);
