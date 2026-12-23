import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Editor as TiptapEditor } from "@tiptap/core";
import { describe, expect, it } from "vite-plus/test";

import {
  Editor,
  EditorSlashMenu,
  editorCommands,
  insertEditorBlock,
} from "#editor/index";
import { createBlockEditorExtensions } from "#editor/presets/block";

import type { EditorSlashItem } from "./parts";

const items = [
  { command: editorCommands.paragraph, label: "Text" },
  { command: editorCommands.heading1, label: "Heading 1" },
  { command: editorCommands.heading2, label: "Heading 2", keywords: ["h2"] },
  { command: editorCommands.bulletList, label: "Bulleted list" },
  { command: editorCommands.orderedList, label: "Numbered list" },
  {
    command: editorCommands.taskList,
    label: "To-do list",
    keywords: ["checklist"],
  },
  { command: editorCommands.blockquote, label: "Quote" },
  { command: editorCommands.codeBlock, label: "Code block" },
  {
    command: editorCommands.horizontalRule,
    label: "Divider",
    keywords: ["horizontal rule"],
  },
] satisfies EditorSlashItem[];

// A new item array on every render.
const FreshItemsMenu = () => (
  <EditorSlashMenu.Root items={[...items]}>
    <EditorSlashMenu.Popup>
      <EditorSlashMenu.List aria-label="Insert block" />
    </EditorSlashMenu.Popup>
  </EditorSlashMenu.Root>
);

describe("Editor slash insertion", () => {
  it("uses the editor keyboard to insert the selected block without leaving a trigger", async () => {
    const editor = new TiptapEditor({
      extensions: createBlockEditorExtensions(),
    });

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <EditorSlashMenu.Root items={items}>
            <EditorSlashMenu.Popup>
              <EditorSlashMenu.List aria-label="Insert block" />
            </EditorSlashMenu.Popup>
          </EditorSlashMenu.Root>
        </Editor.Root>
      );

      const surface = editor.view.dom;

      act(() => {
        surface.focus();
        editor.commands.insertContent("/");
      });

      await screen.findByRole("option", { name: "Heading 1" });
      fireEvent.keyDown(surface, { key: "ArrowDown" });

      const heading = screen.getByRole("option", {
        name: "Heading 1",
        selected: true,
      });

      expect(surface.getAttribute("aria-activedescendant")).toBe(heading.id);
      expect(Object.hasOwn(heading.dataset, "highlighted")).toBeTruthy();
      expect(document.activeElement).toBe(surface);

      fireEvent.keyDown(surface, { key: "Enter" });

      await waitFor(() => {
        expect(screen.queryByRole("listbox")).toBeNull();
      });

      expect(editor.getHTML()).toBe("<h1></h1>");

      act(() => {
        editor.commands.undo();
      });

      // The slash returns too when more than half a second passed since it was typed.
      expect(["<p></p>", "<p>/</p>"]).toContain(editor.getHTML());
    } finally {
      editor.destroy();
    }
  });

  it("ignores suggestion navigation during composition", async () => {
    const editor = new TiptapEditor({
      extensions: createBlockEditorExtensions(),
    });

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <FreshItemsMenu />
        </Editor.Root>
      );

      act(() => {
        editor.view.dom.focus();
        editor.commands.insertContent("/");
      });

      const first = await screen.findByRole("option", { selected: true });
      fireEvent.keyDown(editor.view.dom, {
        key: "ArrowDown",
        isComposing: true,
      });

      expect(screen.getByRole("option", { selected: true })).toBe(first);
    } finally {
      editor.destroy();
    }
  });

  it("keeps the query and history intact if the command fails after preview", async () => {
    const editor = new TiptapEditor({
      extensions: createBlockEditorExtensions(),
    });

    const guarded: EditorSlashItem = {
      label: "Guarded",
      command: {
        apply: (chain) =>
          chain.command(
            ({ tr, dispatch }) =>
              tr.selection.$from.parent.content.size === 0 &&
              dispatch === undefined
          ),
      },
    };

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <EditorSlashMenu.Root items={[guarded]}>
            <EditorSlashMenu.Popup>
              <EditorSlashMenu.List aria-label="Insert" />
            </EditorSlashMenu.Popup>
          </EditorSlashMenu.Root>
        </Editor.Root>
      );

      act(() => {
        editor.view.dom.focus();
        editor.commands.insertContent("/guard");
      });
      fireEvent.click(await screen.findByRole("option", { name: "Guarded" }));

      expect(editor.getText()).toBe("/guard");

      act(() => {
        editor.commands.undo();
      });

      expect(editor.isEmpty).toBeTruthy();
    } finally {
      editor.destroy();
    }
  });

  it("inserts after existing prose without changing its type", async () => {
    const editor = new TiptapEditor({
      extensions: createBlockEditorExtensions(),
      content: "<p>Existing</p>",
      editorProps: { handleScrollToSelection: () => true },
    });

    const heading = {
      label: "Heading",
      command: insertEditorBlock("heading2"),
    };

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <EditorSlashMenu.Root items={[heading]}>
            <EditorSlashMenu.Popup>
              <EditorSlashMenu.List aria-label="Insert" />
            </EditorSlashMenu.Popup>
          </EditorSlashMenu.Root>
        </Editor.Root>
      );
      act(() => {
        editor.view.dom.focus();
        editor.commands.setTextSelection(editor.state.doc.content.size - 1);
        editor.commands.insertContent(" /head");
      });

      fireEvent.click(await screen.findByRole("option", { name: "Heading" }));

      expect(editor.getHTML()).toBe("<p>Existing </p><h2></h2>");

      act(() => {
        editor.commands.undo();
      });

      expect(editor.getHTML()).toBe("<p>Existing</p>");
    } finally {
      editor.destroy();
    }
  });

  it("filters by keyword and preserves the document when Escape dismisses the menu", async () => {
    const editor = new TiptapEditor({
      extensions: createBlockEditorExtensions(),
    });

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <EditorSlashMenu.Root items={items}>
            <EditorSlashMenu.Popup>
              <EditorSlashMenu.List aria-label="Insert block" />
            </EditorSlashMenu.Popup>
          </EditorSlashMenu.Root>
        </Editor.Root>
      );

      const surface = editor.view.dom;

      act(() => {
        surface.focus();
        editor.commands.insertContent("/h2");
      });

      await screen.findByRole("option", { name: "Heading 2" });

      expect(screen.getAllByRole("option")).toHaveLength(1);

      fireEvent.keyDown(surface, { key: "Escape" });

      await waitFor(() => {
        expect(screen.queryByRole("listbox")).toBeNull();
      });

      expect(surface.getAttribute("aria-activedescendant")).toBeNull();
      expect(editor.getText()).toBe("/h2");
    } finally {
      editor.destroy();
    }
  });

  it.each([
    ["/bulleted list", "bulletList"],
    ["/numbered list", "orderedList"],
    ["/checklist", "taskList"],
    ["/quote", "blockquote"],
    ["/code block", "codeBlock"],
    ["/horizontal rule", "horizontalRule"],
  ])("inserts a native block for %s", async (query, type) => {
    const editor = new TiptapEditor({
      extensions: createBlockEditorExtensions(),
    });

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <EditorSlashMenu.Root items={items}>
            <EditorSlashMenu.Popup>
              <EditorSlashMenu.List aria-label="Insert block" />
            </EditorSlashMenu.Popup>
          </EditorSlashMenu.Root>
        </Editor.Root>
      );

      const surface = editor.view.dom;

      act(() => {
        surface.focus();
        editor.commands.insertContent(query);
      });

      await waitFor(() => {
        expect(screen.getAllByRole("option")).toHaveLength(1);
      });

      fireEvent.keyDown(surface, { key: "Enter" });

      expect(editor.state.doc.firstChild?.type.name).toBe(type);
      expect(editor.getText()).not.toContain("/");
      expect(screen.queryByRole("listbox")).toBeNull();

      act(() => {
        editor.commands.undo();
      });

      expect(editor.getHTML()).toBe("<p></p>");
    } finally {
      editor.destroy();
    }
  });

  it("chooses an option by its index when its value is a copy", async () => {
    const editor = new TiptapEditor({
      extensions: createBlockEditorExtensions(),
    });

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <EditorSlashMenu.Root items={items}>
            <EditorSlashMenu.Popup>
              <EditorSlashMenu.List aria-label="Insert block">
                {(item, index) => (
                  <EditorSlashMenu.Item
                    index={index}
                    key={item.label}
                    value={{ ...item }}
                  />
                )}
              </EditorSlashMenu.List>
            </EditorSlashMenu.Popup>
          </EditorSlashMenu.Root>
        </Editor.Root>
      );

      act(() => {
        editor.view.dom.focus();
        editor.commands.insertContent("/h2");
      });

      fireEvent.click(await screen.findByRole("option", { name: "Heading 2" }));

      expect(editor.getHTML()).toBe("<h2></h2>");
    } finally {
      editor.destroy();
    }
  });

  it("keeps an open menu when it re-renders with new item arrays", async () => {
    const editor = new TiptapEditor({
      extensions: createBlockEditorExtensions(),
    });

    try {
      const { rerender } = render(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <FreshItemsMenu />
        </Editor.Root>
      );

      act(() => {
        editor.view.dom.focus();
        editor.commands.insertContent("/");
      });

      await screen.findByRole("listbox", { name: "Insert block" });

      rerender(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <FreshItemsMenu />
        </Editor.Root>
      );

      expect(
        screen.getByRole("listbox", { name: "Insert block" })
      ).toBeTruthy();
    } finally {
      editor.destroy();
    }
  });

  it("isolates the popup and preserves the other editor when an active menu unmounts", async () => {
    const first = new TiptapEditor({
      extensions: createBlockEditorExtensions(),
    });

    const second = new TiptapEditor({
      extensions: createBlockEditorExtensions(),
    });

    try {
      const firstRoot = render(
        <Editor.Root editor={first}>
          <Editor.Content />
          <EditorSlashMenu.Root items={items}>
            <EditorSlashMenu.Popup>
              <EditorSlashMenu.List aria-label="First menu" />
            </EditorSlashMenu.Popup>
          </EditorSlashMenu.Root>
        </Editor.Root>
      );

      render(
        <Editor.Root editor={second}>
          <Editor.Content />
          <EditorSlashMenu.Root items={items}>
            <EditorSlashMenu.Popup>
              <EditorSlashMenu.List aria-label="Second menu">
                {(item) => (
                  <EditorSlashMenu.Item key={item.label} value={item}>
                    <span>{item.label} block</span>
                  </EditorSlashMenu.Item>
                )}
              </EditorSlashMenu.List>
            </EditorSlashMenu.Popup>
          </EditorSlashMenu.Root>
        </Editor.Root>
      );

      act(() => {
        first.view.dom.focus();
        first.commands.insertContent("/");
      });

      await screen.findByRole("listbox", { name: "First menu" });
      firstRoot.unmount();

      expect(screen.queryByRole("listbox")).toBeNull();

      act(() => {
        second.view.dom.focus();
        second.commands.insertContent("/h2");
      });

      await screen.findByRole("listbox", { name: "Second menu" });
      fireEvent.click(screen.getByRole("option", { name: "Heading 2 block" }));

      expect(second.getHTML()).toBe("<h2></h2>");
      expect(first.getText()).toBe("/");
    } finally {
      first.destroy();
      second.destroy();
    }
  });
});
