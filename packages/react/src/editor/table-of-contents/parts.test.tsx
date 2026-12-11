import { act, fireEvent, render, screen } from "@testing-library/react";
import { Editor as TiptapEditor } from "@tiptap/core";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { Editor, EditorTableOfContents, editorCommands } from "#editor/index";
import { createBlockEditorExtensions } from "#editor/presets/block";
import { TableOfContents } from "#table-of-contents/index";

const extensions = createBlockEditorExtensions();

const content =
  "<h1>Notes</h1><p>Opening line.</p><h2>Design</h2><p>Draft.</p><h2>Release</h2>";

let editor: TiptapEditor | null = null;

const setup = (options: { editable?: boolean } = {}) => {
  editor = new TiptapEditor({ content, extensions, ...options });

  render(
    <Editor.Root editor={editor}>
      <Editor.Content />
      <EditorTableOfContents.Root>
        <TableOfContents.List>
          {(entry) => (
            <TableOfContents.Item
              key={entry.id}
              data-entry={entry.id}
              entry={entry}
            >
              <TableOfContents.Trigger title={entry.description} />
            </TableOfContents.Item>
          )}
        </TableOfContents.List>
      </EditorTableOfContents.Root>
    </Editor.Root>
  );

  return editor;
};

const outline = () =>
  screen.getAllByRole("button").map((button) => ({
    id: button.closest("li")?.dataset.entry,
    title: button.textContent,
  }));

const titles = () => outline().map(({ title }) => title);

const positionOf = (instance: TiptapEditor, title: string) => {
  let found = -1;

  instance.state.doc.descendants((node, pos) => {
    if (node.type.name === "heading" && node.textContent === title) {
      found = pos;
    }
  });

  return found;
};

describe("Editor table of contents", () => {
  beforeEach(() => {
    // jsdom has no element scrolling.
    // oxlint-disable-next-line vitest/prefer-spy-on -- there is no method to spy on.
    Element.prototype.scrollTo = vi.fn<() => void>();
  });

  afterEach(() => {
    editor?.destroy();
  });

  it("lists the document's headings without writing to the document", () => {
    const instance = setup();

    expect(titles()).toStrictEqual(["Notes", "Design", "Release"]);
    expect(screen.getByRole("button", { name: "Notes" }).title).toBe(
      "Opening line."
    );
    expect(instance.getHTML()).toBe(content);
    expect(instance.view.dom.querySelector("[id], [tabindex]")).toBeNull();
    expect(instance.can().undo()).toBeFalsy();
  });

  it("keeps an entry's ID while its heading is edited, retyped as another level, or moved down", () => {
    const instance = setup();
    const before = outline();

    act(() => {
      const start = positionOf(instance, "Design") + 1;
      instance.commands.insertContentAt(start, "Visual ");
    });

    act(() => {
      instance
        .chain()
        .setTextSelection(positionOf(instance, "Visual Design") + 1)
        .setHeading({ level: 3 })
        .run();
    });

    act(() => {
      instance.commands.insertContentAt(0, "<h2>Summary</h2>");
    });

    const after = outline();

    expect(after.map(({ title }) => title)).toStrictEqual([
      "Summary",
      "Notes",
      "Visual Design",
      "Release",
    ]);
    expect(after.slice(1).map(({ id }) => id)).toStrictEqual(
      before.map(({ id }) => id)
    );
    expect(before.map(({ id }) => id)).not.toContain(after[0]?.id);
  });

  it("drops a heading that is deleted, emptied or turned into text", () => {
    const instance = setup();

    act(() => {
      instance
        .chain()
        .setTextSelection(positionOf(instance, "Design") + 1)
        .setParagraph()
        .run();
    });

    act(() => {
      const pos = positionOf(instance, "Release");
      instance.commands.deleteRange({ from: pos + 1, to: pos + 8 });
    });

    expect(titles()).toStrictEqual(["Notes"]);
  });

  it("places the caret in the chosen heading", () => {
    const instance = setup();

    fireEvent.click(screen.getByRole("button", { name: "Release" }));

    expect(instance.state.selection.from).toBe(
      positionOf(instance, "Release") + 1
    );
    expect(editorCommands.heading2.isActive?.(instance)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Release" }).dataset.active).toBe(
      ""
    );
  });

  it("leaves a read-only document's selection alone", () => {
    const instance = setup({ editable: false });
    const { selection } = instance.state;

    fireEvent.click(screen.getByRole("button", { name: "Release" }));

    expect(instance.state.selection.eq(selection)).toBeTruthy();
  });
});
