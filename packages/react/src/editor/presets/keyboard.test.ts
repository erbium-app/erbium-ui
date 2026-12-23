import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { createBlockEditorExtensions } from "./block";

describe("page keyboard boundaries", () => {
  let editor: Editor;

  const open = (content: string, position: number) => {
    editor = new Editor({ content, extensions: createBlockEditorExtensions() });
    editor.commands.setTextSelection(position);
  };

  const press = (key: string, shiftKey = false) => {
    editor.view.dom.dispatchEvent(
      new KeyboardEvent("keydown", {
        key,
        shiftKey,
        bubbles: true,
        cancelable: true,
      })
    );
  };

  afterEach(() => {
    editor.destroy();
  });

  it.each([
    ["#", " ", "heading"],
    ["-", " ", "bulletList"],
    ["[ ]", " ", "taskList"],
    ["```", " ", "codeBlock"],
  ])("restores the %s trigger on Backspace", (prefix, input, type) => {
    open(`<p>${prefix}</p>`, prefix.length + 1);
    const { view } = editor;
    const { from, to } = editor.state.selection;
    view.someProp("handleTextInput", (handle) =>
      handle(view, from, to, input, () => editor.state.tr.insertText(input))
    );

    expect(editor.state.doc.firstChild?.type.name).toBe(type);

    press("Backspace");

    expect(editor.getText()).toBe(prefix + input);
  });

  it("nests and lifts a list item with Tab and Shift+Tab", () => {
    const original = "<ul><li><p>A</p></li><li><p>B</p></li></ul>";
    open(original, 8);
    press("Tab");

    expect(editor.getHTML()).toBe(
      "<ul><li><p>A</p><ul><li><p>B</p></li></ul></li></ul>"
    );

    press("Tab", true);

    expect(editor.getHTML()).toBe(original);
    expect(editor.state.selection.from).toBe(8);
  });

  it("leaves an empty final list item on Enter", () => {
    open("<ul><li><p>A</p></li><li><p></p></li></ul>", 8);
    press("Enter");

    expect(editor.getHTML()).toBe("<ul><li><p>A</p></li></ul><p></p>");
    expect(editor.state.selection.$from.depth).toBe(1);
  });

  it("joins paragraphs on Backspace without dropping marks", () => {
    open("<p>A</p><p><strong>B</strong></p>", 4);
    press("Backspace");

    expect(editor.getHTML()).toBe("<p>A<strong>B</strong></p>");
    expect(editor.state.selection.from).toBe(2);
  });

  it("exits a final code block on ArrowDown", () => {
    open("<pre><code>A</code></pre>", 2);
    // jsdom has no layout for ProseMirror to measure the final visual line.
    vi.spyOn(editor.view, "endOfTextblock").mockReturnValue(true);
    press("ArrowDown");

    expect(editor.getHTML()).toBe("<pre><code>A</code></pre><p></p>");
    expect(editor.state.selection.$from.parent.type.name).toBe("paragraph");
  });

  it("can type after an imported final divider using Enter", () => {
    open("<p>A</p><hr>", 2);
    editor.commands.setNodeSelection(3);
    press("Enter");

    expect(editor.getHTML()).toBe("<p>A</p><hr><p></p>");
    expect(editor.state.selection.$from.parent.type.name).toBe("paragraph");
  });
});
