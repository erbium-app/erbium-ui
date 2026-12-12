import { Editor, getSchema } from "@tiptap/core";
import { describe, expect, it } from "vite-plus/test";

import { createComposerExtensions } from "./composer";

describe("composer preset", () => {
  it("limits the default schema to multiline plain text", () => {
    const schema = getSchema(createComposerExtensions());

    expect(Object.keys(schema.nodes).toSorted()).toStrictEqual([
      "doc",
      "hardBreak",
      "paragraph",
      "text",
    ]);
    expect(Object.keys(schema.marks)).toStrictEqual([]);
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
