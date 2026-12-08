import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Editor as TiptapEditor } from "@tiptap/core";
import { describe, expect, it, vi } from "vite-plus/test";

import { Editor, EditorBubbleMenu, EditorToolbar } from "./index";
import type { EditorRootProps, EditorToolbarCommandAction } from "./index";
import { createBlockEditorExtensions } from "./presets/block";

const extensions = createBlockEditorExtensions();

describe("Editor parts", () => {
  it("initializes a named managed editing surface and updates read-only state", async () => {
    const { rerender } = render(
      <Editor.Root
        defaultValue="<p>First block</p>"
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
        defaultValue="<p>Different block</p>"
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

  it("exposes read-only state to the root's data attributes and className", async () => {
    const { container } = render(
      <Editor.Root
        className={({ readOnly }) => (readOnly ? "locked" : "open")}
        extensions={extensions}
        label="Document"
        readOnly
      >
        <Editor.Content />
      </Editor.Root>
    );

    const root = container.firstElementChild;

    await waitFor(() => {
      expect(root?.className).toBe("locked");
    });
    expect(root instanceof HTMLElement && root.dataset.readonly).toBe("");
  });

  it("shows a tabbable formatting toolbar for a text selection and hides it when the selection collapses", async () => {
    const editor = new TiptapEditor({
      content: "<p>First block</p>",
      extensions,
    });

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <EditorBubbleMenu.Root aria-label="Text formatting">
            <EditorToolbar.Command action="toggleBold">
              Bold
            </EditorToolbar.Command>
          </EditorBubbleMenu.Root>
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

      await waitFor(() => {
        expect(screen.getByRole("button", { name: "Bold" }).tabIndex).toBe(0);
      });

      act(() => {
        editor.commands.setTextSelection(1);
      });

      expect(screen.queryByRole("toolbar")).toBeNull();
    } finally {
      editor.destroy();
    }
  });

  it.each([
    ["toggleItalic", "em"],
    ["toggleUnderline", "u"],
    ["toggleStrike", "s"],
    ["toggleCode", "code"],
    ["toggleHighlight", "mark"],
  ] satisfies [EditorToolbarCommandAction, string][])(
    "updates the mark and pressed state for %s",
    (action, tag) => {
      const editor = new TiptapEditor({
        content: "<p>Example text</p>",
        extensions,
      });

      try {
        render(
          <Editor.Root editor={editor}>
            <Editor.Content />
            <EditorToolbar.Root>
              <EditorToolbar.Command action={action}>
                Format
              </EditorToolbar.Command>
            </EditorToolbar.Root>
          </Editor.Root>
        );

        act(() => {
          editor.commands.setTextSelection({ from: 1, to: 8 });
        });

        const button = screen.getByRole("button", {
          name: "Format",
          pressed: false,
        });

        act(() => {
          button.focus();
        });

        fireEvent.click(button);

        expect(editor.getHTML()).toBe(`<p><${tag}>Example</${tag}> text</p>`);
        expect(button.getAttribute("aria-pressed")).toBe("true");
        expect(document.activeElement).toBe(button);

        fireEvent.click(button);

        expect(editor.getHTML()).toBe("<p>Example text</p>");
        expect(button.getAttribute("aria-pressed")).toBe("false");
      } finally {
        editor.destroy();
      }
    }
  );

  it("reports changes from an external editor and leaves its lifecycle with the owner", () => {
    const editor = new TiptapEditor({ extensions });

    const onValueChange =
      vi.fn<NonNullable<EditorRootProps["onValueChange"]>>();

    try {
      const { rerender, unmount } = render(
        <Editor.Root editor={editor} onValueChange={onValueChange}>
          <Editor.Content />
        </Editor.Root>
      );

      act(() => {
        editor.commands.insertContent("External edit");
      });

      expect(onValueChange).toHaveBeenLastCalledWith(
        editor.getJSON(),
        expect.objectContaining({ reason: "transaction" })
      );

      const updatedCallback =
        vi.fn<NonNullable<EditorRootProps["onValueChange"]>>();

      rerender(
        <Editor.Root editor={editor} onValueChange={updatedCallback}>
          <Editor.Content />
        </Editor.Root>
      );

      act(() => {
        editor.commands.insertContent(" again");
      });

      expect(onValueChange).toHaveBeenCalledOnce();
      expect(updatedCallback).toHaveBeenLastCalledWith(
        editor.getJSON(),
        expect.objectContaining({ reason: "transaction" })
      );

      unmount();
      expect(editor.isDestroyed).toBeFalsy();

      editor.commands.insertContent(" after unmount");
      expect(updatedCallback).toHaveBeenCalledOnce();
    } finally {
      editor.destroy();
    }
  });
});
