import { Editor, getSchema } from "@tiptap/core";
import { describe, expect, it, vi } from "vite-plus/test";

import { createComposerExtensions } from "./composer";

describe("composer preset", () => {
  it("reserves plain Enter for the host while Shift+Enter stays in the document", () => {
    const onSubmit = vi.fn<(editor: Editor) => void>();

    const editor = new Editor({
      extensions: createComposerExtensions({ onSubmit }),
    });

    try {
      const enter = (options: KeyboardEventInit = {}) =>
        editor.view.dom.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", ...options })
        );

      enter({ shiftKey: true });
      expect(editor.state.doc.firstChild?.firstChild?.type.name).toBe(
        "hardBreak"
      );
      enter({ repeat: true });
      enter({ isComposing: true });
      expect(onSubmit).not.toHaveBeenCalled();
      enter();
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(editor);
      editor.setEditable(false);
      enter();
      expect(onSubmit).toHaveBeenCalledOnce();
    } finally {
      editor.destroy();
    }
  });

  it("supports structured prompts without a page view", () => {
    const schema = getSchema(createComposerExtensions());

    expect(schema.nodes.heading).toBeDefined();
    expect(schema.nodes.hardBreak).toBeDefined();
    expect(schema.marks.bold).toBeDefined();
  });

  it("keeps history local to each draft even when extensions are shared", () => {
    const extensions = createComposerExtensions();
    const first = new Editor({ extensions });
    const second = new Editor({ extensions });

    try {
      first
        .chain()
        .insertContent("One")
        .setHardBreak()
        .insertContent("Two")
        .run();
      second.commands.insertContent("Other");

      expect(first.getHTML()).toBe("<p>One<br>Two</p>");
      expect(first.commands.undo()).toBeTruthy();
      expect(first.isEmpty).toBeTruthy();
      expect(second.getText()).toBe("Other");
      expect(second.commands.undo()).toBeTruthy();
    } finally {
      first.destroy();
      second.destroy();
    }
  });
});
