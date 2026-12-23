import { Editor } from "@tiptap/core";
import { NodeRangeSelection } from "@tiptap/extension-node-range";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

import { createBlockEditorExtensions } from "#editor/presets/block";

import { selectBlock } from "./selection";

describe("whole block keyboard selection", () => {
  let editor: Editor;
  const original = "<p>A</p><h2>B</h2><p>C</p><p>D</p>";

  const key = (name: string, shiftKey = false, ctrlKey = false) => {
    editor.view.dom.dispatchEvent(
      new KeyboardEvent("keydown", {
        shiftKey,
        ctrlKey,
        key: name,
        bubbles: true,
        cancelable: true,
      })
    );
  };

  const select = (pos: number, extend = false) => {
    const { tr } = editor.state;
    selectBlock(tr, pos, extend);
    editor.view.dispatch(tr);
  };

  beforeEach(() => {
    editor = new Editor({
      content: original,
      extensions: createBlockEditorExtensions({ selectBlocks: true }),
    });
  });

  afterEach(() => {
    editor.destroy();
  });

  it("extends and contracts from a fixed anchor, then returns to text", () => {
    editor.commands.setTextSelection(4);
    key(" ", true, true);

    expect(editor.state.selection).toBeInstanceOf(NodeRangeSelection);

    key("ArrowUp", true);

    expect(
      editor.view.dom.querySelectorAll(".ProseMirror-selectednoderange")
    ).toHaveLength(2);

    key("ArrowDown", true);
    key("ArrowDown", true);

    expect(editor.state.selection.from).toBe(3);
    expect(editor.state.selection.to).toBe(9);

    key("Escape");

    expect(editor.state.selection).toBeInstanceOf(TextSelection);
  });

  it("moves a reverse selection and undoes the entire change", () => {
    select(6);
    select(3, true);
    key("ArrowUp", true, true);

    expect(editor.getHTML()).toBe("<h2>B</h2><p>C</p><p>A</p><p>D</p>");
    expect(editor.state.selection.anchor).toBe(6);
    expect(editor.state.selection.head).toBe(0);

    editor.commands.undo();

    expect(editor.getHTML()).toBe(original);
  });

  it("duplicates the selected range and deletes only the copies", () => {
    select(3);
    select(6, true);
    key("d", false, true);

    expect(editor.state.doc.textContent).toBe("ABCBCD");
    expect(editor.state.selection.from).toBe(9);

    key("Delete");

    expect(editor.getHTML()).toBe(original);
  });

  it("cuts only after both clipboard representations are written", () => {
    select(3);
    select(6, true);

    const cut = (setData: (type: string, value: string) => void) => {
      const event = new Event("cut", { bubbles: true, cancelable: true });
      Object.defineProperty(event, "clipboardData", { value: { setData } });
      editor.view.dom.dispatchEvent(event);
    };

    cut(() => {
      throw new Error("Denied");
    });

    expect(editor.getHTML()).toBe(original);

    const data = new Map<string, string>();
    cut((type, value) => {
      data.set(type, value);
    });

    expect(data.get("text/plain")).toBe("## B\n\nC");
    expect(data.get("text/html")).toContain("</h2><p>C</p>");
    expect(editor.getHTML()).toBe("<p>A</p><p>D</p>");

    editor.commands.undo();

    expect(editor.getHTML()).toBe(original);
  });

  it("preserves blocks after switching to read-only", () => {
    select(0);
    select(3, true);
    editor.setEditable(false);
    key("Delete");
    key("d", false, true);

    expect(editor.getHTML()).toBe(original);
  });

  it("copies complete Markdown blocks and leaves a paragraph after removing all", () => {
    select(0);
    select(9, true);

    expect(
      editor.view.serializeForClipboard(editor.state.selection.content()).text
    ).toBe("A\n\n## B\n\nC\n\nD");

    key("Backspace");

    expect(editor.getHTML()).toBe("<p></p>");
  });
});
