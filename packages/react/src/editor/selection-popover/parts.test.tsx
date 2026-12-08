import { Toolbar } from "@base-ui/react/toolbar";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Editor as TiptapEditor } from "@tiptap/core";
import { describe, expect, it, vi } from "vite-plus/test";

import {
  SelectionPopover,
  useSelectionPopover,
} from "../../selection-popover/index";
import {
  Editor,
  EditorLink,
  EditorSelectionPopover,
  EditorToolbar,
  editorCommands,
} from "../index";
import { createBlockEditorExtensions } from "../presets/block";

const extensions = createBlockEditorExtensions();

const AskButton = () => {
  const { setView } = useSelectionPopover();

  return (
    <Toolbar.Button
      onClick={() => {
        setView("ask");
      }}
      type="button"
    >
      Ask
    </Toolbar.Button>
  );
};

const PopoverEditor = ({ editor }: { editor: TiptapEditor }) => (
  <Editor.Root editor={editor}>
    <Editor.Content />
    <EditorSelectionPopover.Root>
      <SelectionPopover.View value="toolbar">
        <SelectionPopover.Portal>
          <SelectionPopover.Positioner>
            <SelectionPopover.Popup>
              <Toolbar.Root aria-label="Text formatting">
                <EditorToolbar.Button command={editorCommands.bold}>
                  Bold
                </EditorToolbar.Button>
                <AskButton />
                <EditorLink.Root>
                  <EditorLink.Trigger aria-label="Link" />
                  <EditorLink.Portal>
                    <EditorLink.Positioner>
                      <EditorLink.Popup>
                        <EditorLink.Form>
                          <EditorLink.Input aria-label="URL" />
                        </EditorLink.Form>
                      </EditorLink.Popup>
                    </EditorLink.Positioner>
                  </EditorLink.Portal>
                </EditorLink.Root>
              </Toolbar.Root>
            </SelectionPopover.Popup>
          </SelectionPopover.Positioner>
        </SelectionPopover.Portal>
      </SelectionPopover.View>
      <SelectionPopover.View value="ask">
        <SelectionPopover.Portal>
          <SelectionPopover.Positioner side="bottom">
            <SelectionPopover.Popup aria-label="Ask">
              <input aria-label="Prompt" />
            </SelectionPopover.Popup>
          </SelectionPopover.Positioner>
        </SelectionPopover.Portal>
      </SelectionPopover.View>
    </EditorSelectionPopover.Root>
  </Editor.Root>
);

const createEditor = (content = "<p>First block</p>") =>
  new TiptapEditor({ content, extensions });

const mount = (editor: TiptapEditor) => {
  render(<PopoverEditor editor={editor} />);

  vi.spyOn(editor.view, "coordsAtPos").mockReturnValue({
    bottom: 20,
    left: 10,
    right: 90,
    top: 0,
  });
};

const select = (editor: TiptapEditor, from: number, to: number) => {
  act(() => {
    editor.view.dom.focus();
    editor.commands.setTextSelection({ from, to });
  });
};

const toolbar = () =>
  screen.queryByRole("toolbar", { name: "Text formatting" });

describe(EditorSelectionPopover.Root, () => {
  it("shows a tabbable toolbar for a text selection and hides it when the selection collapses", async () => {
    const editor = createEditor();

    try {
      mount(editor);

      expect(toolbar()).toBeNull();

      select(editor, 1, 6);

      expect(toolbar()).not.toBeNull();
      await waitFor(() => {
        expect(screen.getByRole("button", { name: "Bold" }).tabIndex).toBe(0);
      });

      // The toolbar renders beside the content, so Tab reaches it from the text.
      expect(editor.view.dom.parentElement?.contains(toolbar())).toBeTruthy();

      act(() => {
        editor.commands.setTextSelection(1);
      });

      expect(toolbar()).toBeNull();
    } finally {
      editor.destroy();
    }
  });

  it("waits for the pointer to be released before showing", () => {
    const editor = createEditor();

    try {
      mount(editor);

      fireEvent.pointerDown(editor.view.dom, { button: 0 });
      select(editor, 1, 6);

      expect(toolbar()).toBeNull();

      fireEvent.pointerUp(document);

      expect(toolbar()).not.toBeNull();
    } finally {
      editor.destroy();
    }
  });

  it("stays closed for a selection made while the editor has no focus", () => {
    const editor = createEditor();

    try {
      mount(editor);

      act(() => {
        editor.commands.setTextSelection({ from: 1, to: 6 });
      });

      expect(toolbar()).toBeNull();
    } finally {
      editor.destroy();
    }
  });

  it("stays closed inside a code block", () => {
    const editor = createEditor("<pre><code>const value = 1;</code></pre>");

    try {
      mount(editor);
      select(editor, 1, 6);

      expect(toolbar()).toBeNull();
    } finally {
      editor.destroy();
    }
  });

  it("hides on Escape until the selection changes", () => {
    const editor = createEditor();

    try {
      mount(editor);
      select(editor, 1, 6);

      fireEvent.keyDown(editor.view.dom, { key: "Escape" });

      expect(toolbar()).toBeNull();

      select(editor, 1, 6);

      expect(toolbar()).toBeNull();

      select(editor, 1, 4);

      expect(toolbar()).not.toBeNull();
    } finally {
      editor.destroy();
    }
  });

  it("holds the selection in a panel that takes focus", async () => {
    const editor = createEditor();

    try {
      mount(editor);
      select(editor, 1, 6);

      fireEvent.click(screen.getByRole("button", { name: "Ask" }));

      const prompt = await screen.findByRole("textbox", { name: "Prompt" });

      expect(toolbar()).toBeNull();
      await waitFor(() => {
        expect(document.activeElement).toBe(prompt);
      });
      expect(
        editor.view.dom.querySelector("[data-selection-held]")?.textContent
      ).toBe("First");
    } finally {
      editor.destroy();
    }
  });

  it("returns from a panel to the toolbar and the text on Escape", async () => {
    const editor = createEditor();

    try {
      mount(editor);
      select(editor, 1, 6);
      fireEvent.click(screen.getByRole("button", { name: "Ask" }));

      const prompt = await screen.findByRole("textbox", { name: "Prompt" });

      fireEvent.keyDown(prompt, { key: "Escape" });

      expect(editor.view.dom.querySelector("[data-selection-held]")).toBeNull();
      expect(toolbar()).not.toBeNull();
      await waitFor(() => {
        expect(document.activeElement).toBe(editor.view.dom);
      });
      expect([
        editor.state.selection.from,
        editor.state.selection.to,
      ]).toStrictEqual([1, 6]);
    } finally {
      editor.destroy();
    }
  });

  it("keeps the toolbar open while its link form has focus", async () => {
    const editor = createEditor();

    try {
      mount(editor);
      select(editor, 1, 6);

      fireEvent.click(screen.getByRole("button", { name: "Link" }));

      const input = screen.getByRole("textbox", { name: "URL" });

      await waitFor(() => {
        expect(document.activeElement).toBe(input);
      });
      // The form portals into the toolbar's popup, so the toolbar stays open around it.
      expect(toolbar()?.parentElement?.contains(input)).toBeTruthy();
    } finally {
      editor.destroy();
    }
  });

  it("follows formatting from the toolbar", () => {
    const editor = createEditor();

    try {
      mount(editor);
      select(editor, 1, 6);

      fireEvent.click(screen.getByRole("button", { name: "Bold" }));

      expect(editor.getHTML()).toBe("<p><strong>First</strong> block</p>");
      expect(toolbar()).not.toBeNull();
    } finally {
      editor.destroy();
    }
  });
});
