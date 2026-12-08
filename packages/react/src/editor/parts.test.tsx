import { act, render, screen, waitFor } from "@testing-library/react";
import type { JSONContent } from "@tiptap/core";
import { Editor as TiptapEditor } from "@tiptap/core";
import { describe, expect, it, vi } from "vite-plus/test";

import { Editor } from "./index";
import { createBlockEditorExtensions } from "./presets/block";

const extensions = createBlockEditorExtensions();

describe("Editor parts", () => {
  it("initializes a named managed editing surface and updates read-only state", async () => {
    const { rerender } = render(
      <Editor.Root
        defaultContent="<p>First block</p>"
        extensions={extensions}
        label="Document"
      >
        <Editor.Content />
      </Editor.Root>
    );

    const surface = await screen.findByRole("textbox", { name: "Document" });

    expect(surface.textContent).toBe("First block");
    expect(surface.getAttribute("contenteditable")).toBe("true");

    rerender(
      <Editor.Root
        defaultContent="<p>Different block</p>"
        extensions={extensions}
        label="Document"
        readOnly
      >
        <Editor.Content />
      </Editor.Root>
    );

    await waitFor(() => {
      expect(surface.getAttribute("contenteditable")).toBe("false");
    });
    expect(surface.textContent).toBe("First block");
  });

  it("shows the formatting toolbar for a text selection and hides it when the selection collapses", () => {
    const editor = new TiptapEditor({
      content: "<p>First block</p>",
      extensions,
    });

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <Editor.SelectionToolbar aria-label="Text formatting">
            <Editor.Command action="toggleBold">Bold</Editor.Command>
          </Editor.SelectionToolbar>
        </Editor.Root>
      );

      vi.spyOn(editor.view, "coordsAtPos").mockReturnValue({
        bottom: 20,
        left: 10,
        right: 90,
        top: 0,
      });

      expect(screen.queryByRole("toolbar")).toBeNull();

      act(() => {
        editor.view.dom.focus();
        editor.commands.setTextSelection({ from: 1, to: 6 });
      });

      expect(
        screen.getByRole("toolbar", { name: "Text formatting" })
      ).toHaveProperty("textContent", "Bold");

      act(() => {
        editor.commands.setTextSelection(1);
      });

      expect(screen.queryByRole("toolbar")).toBeNull();
    } finally {
      editor.destroy();
    }
  });

  it("reports changes from an external editor and leaves its lifecycle with the owner", () => {
    const editor = new TiptapEditor({ extensions });
    const onDocumentChange = vi.fn<(document: JSONContent) => void>();

    try {
      const { rerender, unmount } = render(
        <Editor.Root editor={editor} onDocumentChange={onDocumentChange}>
          <Editor.Content />
        </Editor.Root>
      );

      act(() => {
        editor.commands.insertContent("External edit");
      });

      expect(onDocumentChange).toHaveBeenLastCalledWith(editor.getJSON());

      const updatedCallback = vi.fn<(document: JSONContent) => void>();

      rerender(
        <Editor.Root editor={editor} onDocumentChange={updatedCallback}>
          <Editor.Content />
        </Editor.Root>
      );

      act(() => {
        editor.commands.insertContent(" again");
      });

      expect(onDocumentChange).toHaveBeenCalledOnce();
      expect(updatedCallback).toHaveBeenLastCalledWith(editor.getJSON());

      unmount();
      expect(editor.isDestroyed).toBeFalsy();

      editor.commands.insertContent(" after unmount");
      expect(updatedCallback).toHaveBeenCalledOnce();
    } finally {
      editor.destroy();
    }
  });
});
