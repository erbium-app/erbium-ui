import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Editor as TiptapEditor } from "@tiptap/core";
import { describe, expect, it, vi } from "vite-plus/test";

import { Editor, EditorToolbar, editorCommands } from "./index";
import type { EditorRootProps } from "./index";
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

  it.each([
    ["italic", "em"],
    ["underline", "u"],
    ["strike", "s"],
    ["code", "code"],
    ["highlight", "mark"],
  ] satisfies [keyof typeof editorCommands, string][])(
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
              <EditorToolbar.Button command={editorCommands[action]}>
                Format
              </EditorToolbar.Button>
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

  it("publishes stable documents without serializing or reporting selection and mode changes", () => {
    const first = new TiptapEditor({ extensions });
    const publish = vi.fn<NonNullable<EditorRootProps["onDocumentChange"]>>();
    const serialize = vi.spyOn(first, "getJSON");

    try {
      const { unmount } = render(
        <Editor.Root editor={first} onDocumentChange={publish} />
      );

      act(() => {
        first.commands.insertContent("Draft");
      });
      const snapshot = publish.mock.calls[0]?.[0];

      expect(snapshot).toBe(first.state.doc);

      act(() => {
        first.commands.setTextSelection(1);
        first.setEditable(false);
        first.setEditable(true);
      });

      expect(publish).toHaveBeenCalledOnce();

      act(() => {
        first.commands.insertContent("New ");
      });

      expect(snapshot?.textContent).toBe("Draft");
      expect(serialize).not.toHaveBeenCalled();

      unmount();
    } finally {
      first.destroy();
    }
  });

  it("moves the subscription when the owner replaces the editor", () => {
    const first = new TiptapEditor({ extensions });
    const second = new TiptapEditor({ extensions });
    const publish = vi.fn<NonNullable<EditorRootProps["onDocumentChange"]>>();

    try {
      const { rerender, unmount } = render(
        <Editor.Root editor={first} onDocumentChange={publish} />
      );

      rerender(<Editor.Root editor={second} onDocumentChange={publish} />);
      act(() => {
        first.commands.insertContent("Detached");
        second.commands.insertContent("Current");
      });

      expect(publish).toHaveBeenCalledOnce();
      expect(publish.mock.lastCall?.[0]).toBe(second.state.doc);

      unmount();
    } finally {
      first.destroy();
      second.destroy();
    }
  });

  it("reports changes from an external editor and leaves its lifecycle with the owner", () => {
    const editor = new TiptapEditor({ extensions });

    const onDocumentChange =
      vi.fn<NonNullable<EditorRootProps["onDocumentChange"]>>();

    try {
      const { rerender, unmount } = render(
        <Editor.Root editor={editor} onDocumentChange={onDocumentChange}>
          <Editor.Content />
        </Editor.Root>
      );

      act(() => {
        editor.commands.insertContent("External edit");
      });

      expect(onDocumentChange).toHaveBeenLastCalledWith(
        editor.state.doc,
        expect.objectContaining({ appendedTransactions: [] })
      );

      const updatedCallback =
        vi.fn<NonNullable<EditorRootProps["onDocumentChange"]>>();

      rerender(
        <Editor.Root editor={editor} onDocumentChange={updatedCallback}>
          <Editor.Content />
        </Editor.Root>
      );

      act(() => {
        editor.commands.insertContent(" again");
      });

      expect(onDocumentChange).toHaveBeenCalledOnce();
      expect(updatedCallback).toHaveBeenLastCalledWith(
        editor.state.doc,
        expect.objectContaining({ appendedTransactions: [] })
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
