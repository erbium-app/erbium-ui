import { Toolbar } from "@base-ui/react/toolbar";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Editor as TiptapEditor } from "@tiptap/core";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import {
  Editor,
  EditorLink,
  EditorSelectionPopover,
  EditorToolbar,
  createEditorSelectionAnchor,
  editorCommands,
  useEditorInstance,
  useEditorSelectionTarget,
} from "#editor/index";
import type { EditorSelectionTarget } from "#editor/index";
import { createBlockEditorExtensions } from "#editor/presets/block";
import {
  SelectionPopover,
  useSelectionPopover,
} from "#selection-popover/index";
import type { SelectionAnchors } from "#selection-popover/index";

const extensions = createBlockEditorExtensions();

const TargetProbe = ({
  onTarget,
}: {
  onTarget: (value: EditorSelectionTarget | null) => void;
}) => {
  const target = useEditorSelectionTarget();

  useEffect(() => {
    onTarget(target);
  }, [onTarget, target]);

  return null;
};

const PopoverEditor = ({
  editor,
  onAnchors,
  onTarget,
}: {
  onTarget?: (value: EditorSelectionTarget | null) => void;
  editor: TiptapEditor;
  onAnchors?: (anchors: SelectionAnchors | null) => void;
}) => (
  <Editor.Root editor={editor}>
    <Editor.Content />
    <EditorSelectionPopover.Root>
      {onTarget && <TargetProbe onTarget={onTarget} />}
      {onAnchors && <AnchorProbe onAnchors={onAnchors} />}
      <SelectionPopover.View value="toolbar">
        <SelectionPopover.Portal>
          <SelectionPopover.Positioner>
            <SelectionPopover.Popup>
              <Toolbar.Root aria-label="Text formatting">
                <EditorToolbar.Button command={editorCommands.bold}>
                  Bold
                </EditorToolbar.Button>
                <SelectionPopover.Trigger
                  view="ask"
                  render={<Toolbar.Button>Ask</Toolbar.Button>}
                />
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
          <SelectionPopover.Positioner anchor="block" side="bottom">
            <SelectionPopover.Popup aria-label="Ask">
              <input aria-label="Prompt" />
              <EditorSelectionPopover.Preview>
                Proposed text
              </EditorSelectionPopover.Preview>
            </SelectionPopover.Popup>
          </SelectionPopover.Positioner>
        </SelectionPopover.Portal>
      </SelectionPopover.View>
    </EditorSelectionPopover.Root>
  </Editor.Root>
);

const ManagedEditor = ({
  onEditor,
}: {
  onEditor: (editor: TiptapEditor | null) => void;
}) => (
  <Editor.Root
    defaultValue="<p>First block</p>"
    extensions={extensions}
    label="Notes"
  >
    <Editor.Content />
    <EditorProbe onEditor={onEditor} />
    <EditorSelectionPopover.Root>
      <SelectionPopover.View value="toolbar">
        <SelectionPopover.Portal>
          <SelectionPopover.Positioner>
            <SelectionPopover.Popup>
              <Toolbar.Root aria-label="Text formatting" />
            </SelectionPopover.Popup>
          </SelectionPopover.Positioner>
        </SelectionPopover.Portal>
      </SelectionPopover.View>
    </EditorSelectionPopover.Root>
  </Editor.Root>
);

const EditorProbe = ({
  onEditor,
}: {
  onEditor: (editor: TiptapEditor | null) => void;
}) => {
  const editor = useEditorInstance();

  useEffect(() => {
    onEditor(editor);
  }, [editor, onEditor]);

  return null;
};

const AnchorProbe = ({
  onAnchors,
}: {
  onAnchors: (anchors: SelectionAnchors | null) => void;
}) => {
  const { anchors } = useSelectionPopover();

  useEffect(() => {
    onAnchors(anchors);
  }, [anchors, onAnchors]);

  return null;
};

const createEditor = (content = "<p>First block</p>") =>
  new TiptapEditor({ content, extensions });

const mount = (
  editor: TiptapEditor,
  onAnchors?: (anchors: SelectionAnchors | null) => void
) => {
  render(<PopoverEditor editor={editor} onAnchors={onAnchors} />);

  vi.spyOn(editor.view, "coordsAtPos").mockReturnValue({
    bottom: 20,
    left: 10,
    right: 90,
    top: 0,
  });
};

const openDraft = (editor: TiptapEditor, from = 1, to = 6) => {
  const seen: (EditorSelectionTarget | null)[] = [];
  render(
    <PopoverEditor
      editor={editor}
      onTarget={(value) => {
        seen.push(value);
      }}
    />
  );
  vi.spyOn(editor.view, "coordsAtPos").mockImplementation((pos) => ({
    bottom: 20,
    left: pos * 10,
    right: pos * 10,
    top: 0,
  }));
  select(editor, from, to);
  fireEvent.click(screen.getByRole("button", { name: "Ask" }));

  return () => seen.at(-1);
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
      expect(
        editor.view.dom.parentElement?.parentElement?.contains(toolbar())
      ).toBeTruthy();

      act(() => {
        editor.commands.setTextSelection(1);
      });

      expect(toolbar()).toBeNull();
    } finally {
      editor.destroy();
    }
  });

  it("renders outside Tiptap's content element in a managed editor and unmounts while open", async () => {
    const managed = new Map<"editor", TiptapEditor | null>();

    const { unmount } = render(
      <ManagedEditor
        onEditor={(editor) => {
          managed.set("editor", editor);
        }}
      />
    );

    const editor = await waitFor(() => {
      const current = managed.get("editor");

      if (!current) {
        throw new Error("The managed editor has not mounted");
      }

      return current;
    });

    vi.spyOn(editor.view, "coordsAtPos").mockReturnValue({
      bottom: 20,
      left: 10,
      right: 90,
      top: 0,
    });
    select(editor, 1, 6);

    // EditorContent moves its element's children when it unmounts, so the view stays outside it.
    expect(document.body.contains(toolbar())).toBeTruthy();
    expect(editor.view.dom.parentElement?.contains(toolbar())).toBeFalsy();
    expect(unmount).not.toThrow();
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

  it("measures a saved thread without changing the live selection and rejects stale positions", () => {
    const editor = createEditor();

    try {
      mount(editor);
      select(editor, 1, 6);
      const thread = editor.state.selection;
      const anchor = createEditorSelectionAnchor(editor, () => thread);
      select(editor, 8, 8);

      expect(anchor.getClientRects()).toHaveLength(1);
      expect(editor.state.selection.from).toBe(8);

      act(() => {
        editor.view.dispatch(editor.state.tr.insertText("New ", 1));
      });

      expect(anchor.getClientRects()).toHaveLength(0);
    } finally {
      editor.destroy();
    }
  });

  it("keeps a selected node as the draft target and invalidates it on removal", () => {
    const editor = createEditor("<p>First</p><p>Second</p>");
    const seen: (EditorSelectionTarget | null)[] = [];

    try {
      render(
        <PopoverEditor
          editor={editor}
          onTarget={(value) => {
            seen.push(value);
          }}
        />
      );
      act(() => {
        editor.view.dom.focus();
        editor.commands.setNodeSelection(7);
      });
      fireEvent.click(screen.getByRole("button", { name: "Ask" }));
      const initial = seen.at(-1);

      act(() => {
        editor.view.dispatch(editor.state.tr.insertText("New ", 1));
      });

      expect(initial?.getSelection()?.toJSON()).toStrictEqual({
        type: "node",
        anchor: 11,
      });

      act(() => {
        editor.commands.deleteSelection();
      });

      expect(initial?.getSelection()).toBeNull();
      expect(seen.at(-1)).toBeNull();
    } finally {
      editor.destroy();
    }
  });

  it("pins a draft to the highlighted range through edits and caret movement", () => {
    const editor = createEditor();

    try {
      const current = openDraft(editor, 6, 1);
      const initial = current();

      act(() => {
        editor.view.dispatch(editor.state.tr.insertText("New ", 1));
        editor.commands.setTextSelection(14);
      });

      expect(initial?.getSelection()?.from).toBe(5);
      expect(current()?.selection.anchor).toBe(10);
      expect(current()?.selection.head).toBe(5);
      expect(current()?.anchor.getBoundingClientRect().left).toBe(50);
      expect(
        editor.view.dom.querySelector("[data-selection-held]")?.textContent
      ).toBe("First");
    } finally {
      editor.destroy();
    }
  });

  it("invalidates the target when the selected text is replaced and never retargets a stale save", () => {
    const editor = createEditor();

    try {
      const current = openDraft(editor);
      const initial = current();

      expect(initial?.selection.to).toBe(6);

      act(() => {
        editor.view.dispatch(editor.state.tr.insertText("Other", 1, 6));
      });

      expect(current()).toBeNull();
      expect(initial?.getSelection()).toBeNull();

      fireEvent.keyDown(screen.getByRole("textbox", { name: "Prompt" }), {
        key: "Escape",
      });
      select(editor, 7, 12);
      fireEvent.click(screen.getByRole("button", { name: "Ask" }));

      expect(current()?.selection.from).toBe(7);
      expect(initial?.getSelection()).toBeNull();
    } finally {
      editor.destroy();
    }
  });

  it("restores the original range on Escape and retires the draft reader", () => {
    const editor = createEditor();

    try {
      const current = openDraft(editor);
      const initial = current();

      act(() => {
        editor.commands.setTextSelection(10);
      });
      fireEvent.keyDown(screen.getByRole("textbox", { name: "Prompt" }), {
        key: "Escape",
      });

      expect(editor.state.selection.from).toBe(1);
      expect(editor.state.selection.to).toBe(6);
      expect(initial?.getSelection()).toBeNull();
      expect(current()).toBeNull();
    } finally {
      editor.destroy();
    }
  });

  it("follows a new output block while the prompt holds focus", async () => {
    const editor = createEditor("<p>First</p><p>Next</p>");
    const seen: (SelectionAnchors | null)[] = [];

    try {
      mount(editor, (anchors) => {
        seen.push(anchors);
      });
      select(editor, 1, 6);
      fireEvent.click(screen.getByRole("button", { name: "Ask" }));
      const prompt = await screen.findByRole("textbox", { name: "Prompt" });

      await waitFor(() => {
        expect(document.activeElement).toBe(prompt);
      });

      expect(seen.at(-1)?.block).toBe(editor.view.dom.firstElementChild);

      act(() => {
        editor.commands.setTextSelection(10);
      });

      expect(seen.at(-1)?.block).toBe(editor.view.dom.lastElementChild);
      expect(document.activeElement).toBe(prompt);
    } finally {
      editor.destroy();
    }
  });

  it("previews inline without changing the document and removes the widget on Escape", async () => {
    const editor = createEditor();

    try {
      mount(editor);
      select(editor, 1, 6);
      fireEvent.click(screen.getByRole("button", { name: "Ask" }));
      const prompt = await screen.findByRole("textbox", { name: "Prompt" });

      expect(editor.view.dom.textContent).toBe("FirstProposed text block");
      expect(editor.getHTML()).toBe("<p>First block</p>");

      fireEvent.keyDown(prompt, { key: "Escape" });
      await waitFor(() => {
        expect(editor.view.dom.textContent).toBe("First block");
      });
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

  it("keeps its anchors while formatting and moves with a new range", () => {
    const editor = createEditor();
    const seen: (SelectionAnchors | null)[] = [];

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <EditorSelectionPopover.Root>
            <AnchorProbe
              onAnchors={(anchors) => {
                seen.push(anchors);
              }}
            />
          </EditorSelectionPopover.Root>
        </Editor.Root>
      );
      select(editor, 1, 6);

      const opened = seen.at(-1);

      act(() => {
        editor.commands.toggleBold();
      });

      expect(seen.at(-1)).toBe(opened);

      select(editor, 1, 4);

      expect(seen.at(-1)).not.toBe(opened);
      expect(seen.at(-1)).not.toBeNull();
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
