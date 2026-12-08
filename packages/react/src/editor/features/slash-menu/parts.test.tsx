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

      act(() => {
        editor.commands.undo();
      });

      expect(editor.getHTML()).toBe("<p></p>");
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
          <Editor.SlashMenu aria-label="First menu" items={items} />
        </Editor.Root>
      );

      render(
        <Editor.Root editor={second}>
          <Editor.Content />
          <Editor.SlashMenu
            aria-label="Second menu"
            items={items}
            renderItem={({ label }) => <span>{label} block</span>}
          />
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
