import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Editor as TiptapEditor } from "@tiptap/core";
import { describe, expect, it } from "vite-plus/test";

import { Editor } from "../../index";
import { createBlockEditorExtensions } from "../../presets/block";
import type { EditorSlashItem } from "./parts";

const items = [
  { action: "paragraph", label: "Text" },
  { action: "heading1", label: "Heading 1" },
  { action: "heading2", label: "Heading 2", keywords: ["h2"] },
] satisfies EditorSlashItem[];

describe("Editor slash insertion", () => {
  it("uses the editor keyboard to insert the selected block without leaving a trigger", async () => {
    const editor = new TiptapEditor({
      extensions: createBlockEditorExtensions(),
    });

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <Editor.SlashMenu aria-label="Insert block" items={items} />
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
      expect(document.activeElement).toBe(surface);

      fireEvent.keyDown(surface, { key: "Enter" });

      await waitFor(() => {
        expect(screen.queryByRole("listbox")).toBeNull();
      });

      expect(editor.getHTML()).toBe("<h1></h1>");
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
          <Editor.SlashMenu aria-label="Insert block" items={items} />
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
});
