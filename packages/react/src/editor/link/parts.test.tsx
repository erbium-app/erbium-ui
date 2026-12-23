import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Editor as TiptapEditor } from "@tiptap/core";
import { StarterKit } from "@tiptap/starter-kit";
import { describe, expect, it, vi } from "vite-plus/test";

import { Editor, EditorLink, EditorToolbar } from "#editor/index";
import { createBlockEditorExtensions } from "#editor/presets/block";

import { normalizeLinkHref } from "./core";

const extensions = createBlockEditorExtensions();

const LinkEditor = ({ editor }: { editor: TiptapEditor }) => (
  <Editor.Root editor={editor}>
    <Editor.Content />
    <EditorToolbar.Root>
      <EditorLink.Root>
        <EditorLink.Trigger aria-label="Link" />
        <EditorLink.Portal>
          <EditorLink.Positioner>
            <EditorLink.Popup>
              <EditorLink.Form>
                <EditorLink.Input aria-label="URL" />
                <button type="submit">Apply</button>
                <EditorLink.Remove>Remove</EditorLink.Remove>
              </EditorLink.Form>
            </EditorLink.Popup>
          </EditorLink.Positioner>
        </EditorLink.Portal>
      </EditorLink.Root>
    </EditorToolbar.Root>
  </Editor.Root>
);

const createEditor = (content: string, editorExtensions = extensions) => {
  const editor = new TiptapEditor({ content, extensions: editorExtensions });

  vi.spyOn(editor.view, "coordsAtPos").mockReturnValue({
    bottom: 20,
    left: 10,
    right: 90,
    top: 0,
  });

  return editor;
};

const openForm = () => {
  fireEvent.click(screen.getByRole("button", { name: "Link" }));

  return screen.getByRole<HTMLInputElement>("textbox", { name: "URL" });
};

const typeUrl = (input: HTMLInputElement, value: string) => {
  fireEvent.change(input, { target: { value } });
};

describe("Editor link", () => {
  it.each([
    ["  https://erbium.dev/docs ", "https://erbium.dev/docs"],
    ["erbium.dev/docs", "https://erbium.dev/docs"],
    ["mailto:team@erbium.dev", "mailto:team@erbium.dev"],
    ["/guides#links", "/guides#links"],
    ["not a url", null],
    ["", null],
    ["notes", null],
    ["localhost:3000", "https://localhost:3000"],
    ["example.com:8080/x", "https://example.com:8080/x"],
    ["192.168.1.5:8080", "https://192.168.1.5:8080"],
    ["john@example.com", "mailto:john@example.com"],
    ["tel:5551234", "tel:5551234"],
  ])("normalizes %j", (input, expected) => {
    expect(normalizeLinkHref(input)).toBe(expected);
  });

  it("links the selected text in one undoable change", () => {
    const editor = createEditor("<p>Read the guide today</p>");

    try {
      render(<LinkEditor editor={editor} />);

      act(() => {
        editor.commands.setTextSelection({ from: 10, to: 15 });
      });

      const input = openForm();

      expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();

      typeUrl(input, "erbium.dev/guide");
      fireEvent.submit(input);

      expect(editor.getHTML()).toBe(
        '<p>Read the <a target="_blank" rel="noopener noreferrer nofollow" href="https://erbium.dev/guide">guide</a> today</p>'
      );
      expect(editor.state.selection).toMatchObject({ from: 10, to: 15 });

      editor.commands.undo();

      expect(editor.getHTML()).toBe("<p>Read the guide today</p>");
    } finally {
      editor.destroy();
    }
  });

  it("edits the whole link around a caret", () => {
    const editor = createEditor(
      '<p>Read the <a href="https://erbium.dev">guide</a> today</p>'
    );

    try {
      render(<LinkEditor editor={editor} />);

      act(() => {
        editor.commands.setTextSelection(12);
      });

      expect(
        screen
          .getByRole("button", { name: "Link" })
          .getAttribute("aria-pressed")
      ).toBe("true");

      const input = openForm();

      expect(input.value).toBe("https://erbium.dev");

      typeUrl(input, "https://erbium.dev/editor");
      fireEvent.submit(input);

      expect(editor.getHTML()).toBe(
        '<p>Read the <a target="_blank" rel="noopener noreferrer nofollow" href="https://erbium.dev/editor">guide</a> today</p>'
      );
      expect(editor.state.selection.from).toBe(12);
    } finally {
      editor.destroy();
    }
  });

  it("removes the link around a caret and keeps its text", () => {
    const editor = createEditor(
      '<p>Read the <a href="https://erbium.dev">guide</a> today</p>'
    );

    try {
      render(<LinkEditor editor={editor} />);

      act(() => {
        editor.commands.setTextSelection(12);
      });

      openForm();
      fireEvent.click(screen.getByRole("button", { name: "Remove" }));

      expect(editor.getHTML()).toBe("<p>Read the guide today</p>");
      expect(screen.queryByRole("textbox", { name: "URL" })).toBeNull();

      editor.commands.undo();

      expect(editor.isActive("link")).toBeTruthy();
    } finally {
      editor.destroy();
    }
  });

  it("keeps the form open for an unsupported URL and returns to the text on Escape", async () => {
    const editor = createEditor("<p>Read the guide today</p>");

    try {
      render(<LinkEditor editor={editor} />);

      act(() => {
        editor.commands.setTextSelection({ from: 10, to: 15 });
      });

      const input = openForm();

      // oxlint-disable-next-line no-script-url -- The test checks that the form rejects it.
      typeUrl(input, "javascript:alert(1)");
      fireEvent.submit(input);

      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(editor.getHTML()).toBe("<p>Read the guide today</p>");

      typeUrl(input, "not a url");
      fireEvent.submit(input);

      expect(screen.getByRole("textbox", { name: "URL" })).toBe(input);

      fireEvent.keyDown(input, { key: "Escape" });

      expect(screen.queryByRole("textbox", { name: "URL" })).toBeNull();

      await waitFor(() => {
        expect(document.activeElement).toBe(editor.view.dom);
      });

      expect(editor.getHTML()).toBe("<p>Read the guide today</p>");
    } finally {
      editor.destroy();
    }
  });

  it("maps the target across edits and closes when its text is deleted", () => {
    const editor = createEditor("<p>Read the guide today</p>");

    try {
      render(<LinkEditor editor={editor} />);

      act(() => {
        editor.commands.setTextSelection({ from: 10, to: 15 });
      });

      const input = openForm();

      act(() => {
        editor.commands.insertContentAt(1, "Please ");
      });

      typeUrl(input, "https://erbium.dev");
      fireEvent.submit(input);

      expect(editor.getHTML()).toContain('href="https://erbium.dev">guide</a>');

      act(() => {
        editor.commands.setTextSelection({ from: 17, to: 22 });
      });

      openForm();

      act(() => {
        editor.commands.deleteRange({ from: 17, to: 22 });
      });

      expect(screen.queryByRole("textbox", { name: "URL" })).toBeNull();
    } finally {
      editor.destroy();
    }
  });

  it("disables the trigger without the Link extension, outside a link, or in read-only", () => {
    const withoutLink = createEditor("<p>Plain text</p>", [
      StarterKit.configure({ link: false }),
    ]);

    const editor = createEditor("<p>Plain text</p>");

    try {
      const { unmount } = render(<LinkEditor editor={withoutLink} />);

      act(() => {
        withoutLink.commands.setTextSelection({ from: 1, to: 6 });
      });

      expect(
        screen
          .getByRole("button", { name: "Link" })
          .getAttribute("aria-disabled")
      ).toBe("true");

      unmount();
      render(<LinkEditor editor={editor} />);

      act(() => {
        editor.commands.setTextSelection(3);
      });

      const trigger = screen.getByRole("button", { name: "Link" });

      expect(trigger.getAttribute("aria-disabled")).toBe("true");

      act(() => {
        editor.commands.setTextSelection({ from: 1, to: 6 });
        editor.setEditable(false);
      });

      expect(trigger.getAttribute("aria-disabled")).toBe("true");

      fireEvent.click(trigger);

      expect(screen.queryByRole("textbox", { name: "URL" })).toBeNull();
    } finally {
      withoutLink.destroy();
      editor.destroy();
    }
  });
});
