import { fireEvent } from "@testing-library/react";
import { Editor } from "@tiptap/core";
import { Slice } from "@tiptap/pm/model";
import { describe, expect, it, vi } from "vite-plus/test";

import { createBlockEditorExtensions } from "#editor/presets/block";
import { createComposerExtensions } from "#editor/presets/composer";

import type { EditorClipboardOptions } from "./clipboard";

const file = new File(["sample"], "sample.txt", { type: "text/plain" });

describe.each([createBlockEditorExtensions, createComposerExtensions])(
  "file transfer %s",
  (preset) => {
    it("hands files to the host without swallowing mixed Markdown", () => {
      const onFiles = vi
        .fn<NonNullable<EditorClipboardOptions["onFiles"]>>()
        .mockReturnValue(true);

      const editor = new Editor({
        extensions: preset({ clipboard: { onFiles } }),
      });

      try {
        fireEvent.paste(editor.view.dom, {
          clipboardData: {
            files: [file],
            types: ["text/plain", "Files"],
            getData: (type: string) =>
              type === "text/plain" ? "**bold**" : "",
          },
        });
        expect(onFiles).toHaveBeenCalledExactlyOnceWith([file], {
          editor,
          origin: "paste",
        });
        expect(editor.getHTML()).toBe("<p><strong>bold</strong></p>");
        editor.commands.undo();
        expect(editor.isEmpty).toBeTruthy();
      } finally {
        editor.destroy();
      }
    });

    it("only claims external drops while editable", () => {
      const onFiles = vi
        .fn<NonNullable<EditorClipboardOptions["onFiles"]>>()
        .mockReturnValue(true);

      const editor = new Editor({
        extensions: preset({ clipboard: { onFiles } }),
      });

      const event = Object.assign(new MouseEvent("drop"), {
        dataTransfer: null,
      });

      Object.defineProperty(event, "dataTransfer", {
        value: { files: [file] },
      });

      const drop = (internal: boolean) =>
        editor.view.someProp("handleDrop", (handle) =>
          handle(editor.view, event, Slice.empty, internal)
        );

      try {
        drop(true);
        expect(onFiles).not.toHaveBeenCalled();
        expect(drop(false)).toBeTruthy();
        editor.setEditable(false);
        drop(false);
        expect(onFiles).toHaveBeenCalledExactlyOnceWith([file], {
          editor,
          origin: "drop",
        });
      } finally {
        editor.destroy();
      }
    });
  }
);
