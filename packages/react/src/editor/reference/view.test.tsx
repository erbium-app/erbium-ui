import { act, fireEvent, render, screen } from "@testing-library/react";
import { Editor as TiptapEditor } from "@tiptap/core";
import { describe, expect, it, vi } from "vite-plus/test";

import { createEditorReferenceView, Editor } from "#editor/index";
import type { EditorReferenceViewProps } from "#editor/index";
import { createComposerExtensions } from "#editor/presets/composer";

import { createEditorReferenceExtensions } from "./index";

const image = { scope: "s", id: "i", kind: "image", label: "Image 1" };

const Removable = ({ remove }: EditorReferenceViewProps) => (
  <button type="button" onClick={remove}>
    Remove
  </button>
);

describe("reference node view", () => {
  it("draws the view, keeps focus on press and activates it with Enter", async () => {
    const opened = vi.fn<(label: string) => void>();

    const Mention = ({
      reference,
      editable,
      selected,
    }: EditorReferenceViewProps) => (
      <button
        type="button"
        tabIndex={editable ? -1 : 0}
        data-selected={selected}
        onClick={() => {
          opened(reference?.label ?? "");
        }}
      >
        @{reference?.label}
      </button>
    );

    const onSubmit = vi.fn<() => void>();

    const editor = new TiptapEditor({
      extensions: createComposerExtensions({
        extensions: createEditorReferenceExtensions(
          createEditorReferenceView(Mention)
        ),
        onSubmit,
      }),
      content: {
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "reference", attrs: image }] },
        ],
      },
    });

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
        </Editor.Root>
      );

      const mention = await screen.findByRole("button", { name: "@Image 1" });

      act(() => {
        editor.view.dom.focus();
      });

      const press = fireEvent.mouseDown(mention);

      act(() => {
        editor.commands.setNodeSelection(1);
      });
      fireEvent.keyDown(editor.view.dom, { key: "Enter" });

      expect({
        kept: !press,
        tabIndex: mention.tabIndex,
        opened: opened.mock.calls.flat(),
        sent: onSubmit.mock.calls.length,
      }).toStrictEqual({
        kept: true,
        tabIndex: -1,
        opened: ["Image 1"],
        sent: 0,
      });
    } finally {
      editor.destroy();
    }
  });

  it("removes only its own mention, as one Undo step", async () => {
    const mention = { type: "reference", attrs: image };

    const editor = new TiptapEditor({
      extensions: createComposerExtensions({
        extensions: createEditorReferenceExtensions(
          createEditorReferenceView(Removable)
        ),
      }),
      content: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [mention, { type: "text", text: " and " }, mention],
          },
        ],
      },
    });

    const mentions = () =>
      Array.from(
        editor.state.doc.firstChild?.children ?? [],
        ({ type }) => type.name
      );

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
        </Editor.Root>
      );

      const buttons = await screen.findAllByRole("button");

      act(() => {
        buttons[1]?.click();
      });

      expect(mentions()).toStrictEqual(["reference", "text"]);

      act(() => {
        editor.commands.undo();
      });

      expect(mentions()).toStrictEqual(["reference", "text", "reference"]);
    } finally {
      editor.destroy();
    }
  });

  it("activates the marked button with Enter, before the first one", async () => {
    const retried = vi.fn<() => void>();

    const editor = new TiptapEditor({
      extensions: createComposerExtensions({
        extensions: createEditorReferenceExtensions(
          createEditorReferenceView(() => (
            <>
              <button type="button">Open</button>
              <button type="button" data-editor-activate="" onClick={retried}>
                Retry
              </button>
            </>
          ))
        ),
      }),
      content: {
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "reference", attrs: image }] },
        ],
      },
    });

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
        </Editor.Root>
      );
      await screen.findByRole("button", { name: "Retry" });

      act(() => {
        editor.commands.setNodeSelection(1);
      });
      fireEvent.keyDown(editor.view.dom, { key: "Enter" });

      expect(retried).toHaveBeenCalledOnce();
    } finally {
      editor.destroy();
    }
  });
});
