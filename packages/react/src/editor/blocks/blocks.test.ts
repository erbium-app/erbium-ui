import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vite-plus/test";

import { turnIntoEditorBlock } from "#editor/block-type/convert";
import { insertEditorBlock } from "#editor/block-type/core";
import type { EditorBlockType } from "#editor/block-type/core";
import { selectionType } from "#editor/block-type/range";
import {
  canRunEditorCommand,
  editorCommands,
  runEditorCommand,
} from "#editor/core";
import type { EditorCommand } from "#editor/core";
import { createMarkdownSerializer } from "#editor/markdown/core";
import { createBlockEditorExtensions } from "#editor/presets/block";

import { editorTableCommands, pageBlocks } from "./index";

let editor: Editor;

const open = (content: string, extensions = pageBlocks) => {
  editor = new Editor({
    content,
    extensions: createBlockEditorExtensions({ extensions }),
  });
};

const run = (command: EditorCommand) =>
  runEditorCommand(editor, command, editor.chain());

const press = (key: string) =>
  editor.view.someProp("handleKeyDown", (handle) =>
    handle(editor.view, new KeyboardEvent("keydown", { key }))
  );

const callout = (content: string, tone = "note") =>
  `<div data-tone="${tone}" data-type="callout" role="note">${content}</div>`;

describe("page blocks", () => {
  afterEach(() => {
    editor.destroy();
  });

  it.each<[EditorBlockType, string, string]>([
    ["toggle", "details", "detailsSummary"],
    ["callout", "callout", "paragraph"],
    ["table", "table", "paragraph"],
  ])(
    "inserts a %s with the caret where typing starts",
    (type, node, parent) => {
      open("<p></p>");
      const before = editor.getHTML();

      expect(run(insertEditorBlock(type))).toBeTruthy();
      expect(editor.state.doc.firstChild?.type.name).toBe(node);
      expect(editor.state.selection.$from.parent.type.name).toBe(parent);

      editor.commands.undo();

      expect(editor.getHTML()).toBe(before);
    }
  );

  it("offers none of them to an editor without their nodes", () => {
    open("<p>Text</p>", []);

    const commands = [
      insertEditorBlock("toggle"),
      insertEditorBlock("callout"),
      insertEditorBlock("table"),
      turnIntoEditorBlock("callout"),
      editorTableCommands.addRowAfter,
    ];

    expect(
      commands.some((command) => canRunEditorCommand(editor, command))
    ).toBeFalsy();
  });

  it("turns lines into a callout and back without losing marks", () => {
    const text = "<p>One <strong>bold</strong></p><p>Two</p>";
    open(text);
    editor.commands.selectAll();
    editor.commands.setTextSelection({ from: 1, to: 14 });
    run(turnIntoEditorBlock("callout"));

    expect(editor.getHTML()).toBe(callout(text));
    expect(selectionType(editor.state.selection)).toBe("paragraph");

    editor.commands.setTextSelection(2);
    press("Backspace");

    expect(editor.getHTML()).toBe(text);
  });

  it("turns lines into a toggle, the first as its title", () => {
    open("<p><strong>Title</strong></p><p>Body</p>");
    editor.commands.setTextSelection({ from: 1, to: 12 });
    run(turnIntoEditorBlock("toggle"));

    expect(editor.getHTML()).toBe(
      '<details open=""><summary><strong>Title</strong></summary><div data-type="detailsContent"><p>Body</p></div></details>'
    );
  });

  it("keeps a line that a title cannot hold", () => {
    open("<p>One<br>two</p>");

    expect(run(turnIntoEditorBlock("toggle"))).toBeFalsy();
  });

  it("leaves a callout with Enter on an empty last line", () => {
    open(callout("<p>Text</p><p></p>"));
    editor.commands.setTextSelection(8);
    press("Enter");

    expect(editor.getHTML()).toBe(`${callout("<p>Text</p>")}<p></p>`);
  });

  it("edits rows and columns around the caret", () => {
    open("<p></p>");
    run(insertEditorBlock("table"));
    run(editorTableCommands.addRowAfter);
    run(editorTableCommands.deleteColumn);
    const table = editor.state.doc.firstChild;

    expect([table?.childCount, table?.firstChild?.childCount]).toStrictEqual([
      4, 2,
    ]);

    run(editorTableCommands.deleteTable);

    expect(editor.getHTML()).toBe("<p></p>");
    expect(
      canRunEditorCommand(editor, editorTableCommands.addRowAfter)
    ).toBeFalsy();
  });

  it("duplicates and moves a whole callout", () => {
    open(`<p>First</p>${callout("<p>Text</p>", "warning")}`);
    editor.commands.setTextSelection(10);
    run(editorCommands.moveBlockUp);
    run(editorCommands.duplicateBlock);
    const block = callout("<p>Text</p>", "warning");

    expect(editor.getHTML()).toBe(`${block}${block}<p>First</p>`);
  });

  it("exports Markdown that keeps every word", () => {
    open(
      [
        callout("<p>Careful</p><p>Twice</p>", "warning"),
        "<details><summary>More</summary><div data-type='detailsContent'><p>Hidden</p></div></details>",
        "<table><tr><th>Name</th></tr><tr><td>Ada</td></tr></table>",
      ].join("")
    );
    const markdown = createMarkdownSerializer(pageBlocks)(editor.getJSON());

    expect(markdown).toContain("> [!WARNING]\n> Careful\n>\n> Twice");
    expect(markdown).toContain(
      "<details>\n<summary>More</summary>\n\nHidden\n\n</details>"
    );
    expect(markdown).toMatch(/\| Name +\|\n\| -+ \|\n\| Ada +\|/u);
  });

  it("reads an unknown tone as a note", () => {
    open(callout("<p>Text</p>", "loud"));

    expect(editor.getHTML()).toBe(callout("<p>Text</p>"));
  });
});
