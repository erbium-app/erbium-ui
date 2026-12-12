import { act, fireEvent, render, screen } from "@testing-library/react";
import { Editor as TiptapEditor, Node } from "@tiptap/core";
import { describe, expect, it, vi } from "vite-plus/test";

import { Editor, EditorSuggestionMenu as Menu } from "#editor/index";
import { createMarkdownSerializer } from "#editor/markdown/index";
import { createComposerExtensions } from "#editor/presets/composer";
import { readBlockDocument } from "#editor/schema/index";

// Host-owned fixture. Only the draft JSON carries identity, never external HTML.
const reference = Node.create({
  name: "reference",
  inline: true,
  group: "inline",
  atom: true,
  addAttributes: () => ({
    id: { default: null },
    scopeId: { default: null },
    kind: { default: null },
    label: { default: null },
  }),
  renderHTML: ({ node }) => ["span", {}, String(node.attrs.label)],
  renderMarkdown: (node) => String(node.attrs?.label),
});

const serialize = createMarkdownSerializer([reference]);

const attrs = {
  id: "private-id",
  scopeId: "space",
  kind: "file",
  label: "@file.ts",
};

describe("inline reference fixture", () => {
  it("inserts one undoable reference before Enter can submit", async () => {
    const onSubmit = vi.fn<(editor: TiptapEditor) => void>();

    const editor = new TiptapEditor({
      extensions: createComposerExtensions({
        extensions: [reference],
        clipboard: { serialize },
        onSubmit,
      }),
    });

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <Menu.Root
            scopeKey="space"
            sources={{
              "@": {
                items: [
                  {
                    id: attrs.id,
                    label: attrs.label,
                    command: {
                      apply: (chain) =>
                        chain.insertContent({ type: "reference", attrs }),
                    },
                  },
                ],
              },
            }}
          >
            <Menu.Popup>
              <Menu.List aria-label="Files" />
            </Menu.Popup>
          </Menu.Root>
        </Editor.Root>
      );
      act(() => {
        editor.view.dom.focus();
        editor.commands.insertContent("See @fi");
      });
      await screen.findByRole("option");
      fireEvent.keyDown(editor.view.dom, { key: "Enter" });
      expect(onSubmit).not.toHaveBeenCalled();
      expect(editor.state.doc.firstChild?.lastChild?.attrs).toMatchObject(
        attrs
      );
      expect(serialize(editor.getJSON())).toBe("See @file.ts");
      act(() => {
        editor.commands.undo();
      });
      expect(editor.state.doc.firstChild?.lastChild?.type.name).not.toBe(
        "reference"
      );
      act(() => {
        editor.commands.redo();
      });
      expect(editor.state.doc.firstChild?.lastChild?.attrs).toMatchObject(
        attrs
      );
    } finally {
      editor.destroy();
    }
  });

  it("projects a restored draft in order even after the live editor changes", () => {
    const editor = new TiptapEditor({
      extensions: createComposerExtensions([reference]),
      content: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              { type: "text", text: "Read", marks: [{ type: "bold" }] },
              { type: "reference", attrs },
              { type: "text", text: "now", marks: [{ type: "code" }] },
            ],
          },
        ],
      },
    });

    try {
      const snapshot = {
        doc: editor.getJSON(),
        quotes: ["selection"],
        attachmentIds: ["upload"],
      };

      editor.commands.clearContent();

      const parts = snapshot.doc.content?.[0]?.content?.map((node) =>
        node.type === "reference"
          ? node
          : {
              markdown: serialize({
                type: "doc",
                content: [{ type: "paragraph", content: [node] }],
              }),
            }
      );

      expect(parts).toMatchObject([
        { markdown: "**Read**" },
        { type: "reference", attrs },
        { markdown: "`now`" },
      ]);
      expect(serialize(snapshot.doc)).toBe("**Read**@file.ts`now`");
      expect(editor.isEmpty).toBeTruthy();
    } finally {
      editor.destroy();
    }
  });

  it("copies readable labels and keeps unknown atoms out of stored pages", () => {
    const editor = new TiptapEditor({
      extensions: createComposerExtensions({
        extensions: [reference],
        clipboard: { serialize },
      }),
      content: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              { type: "reference", attrs },
              { type: "reference", attrs },
            ],
          },
        ],
      },
    });

    try {
      editor.commands.selectAll();

      const { text, dom } = editor.view.serializeForClipboard(
        editor.state.selection.content()
      );

      expect(text).toBe("@file.ts@file.ts");
      expect(dom.textContent).toBe(text);
      expect(dom.outerHTML).not.toContain(attrs.id);
      expect(() => readBlockDocument(editor.getJSON())).toThrow(
        /Unknown node/u
      );
    } finally {
      editor.destroy();
    }
  });
});
