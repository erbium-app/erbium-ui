// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";

import {
  editorReferenceText,
  projectEditorReferences,
  readEditorReferences,
  restoreEditorReferences,
} from "./index";

const image = {
  scope: "draft-1",
  id: "upload-1",
  kind: "image",
  label: "Image 1",
};

describe("server reference projection", () => {
  it("validates and projects a stored draft without a DOM or editor instance", () => {
    const stored = {
      type: "doc",
      attrs: { attachments: [image] },
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Pose from " },
            { type: "reference", attrs: image },
            { type: "reference", attrs: { ...image, scope: "other" } },
          ],
        },
      ],
    };

    const restored = restoreEditorReferences(
      stored,
      (reference) => reference.scope === "draft-1"
    );

    expect(readEditorReferences(restored)).toStrictEqual([image]);
    expect(projectEditorReferences(restored)).toStrictEqual({
      parts: [
        { type: "text", text: "Pose from " },
        { type: "reference", key: "r1" },
        { type: "text", text: "@Image 1" },
      ],
      references: [{ ...image, key: "r1", mentioned: true, attached: true }],
    });
  });

  it.each([
    ["\u200B", "@Reference"],
    ["a\u200Fb\u061C\u2028c\uFEFF", "@abc"],
    ["\u202Eevil", "@evil"],
    ["نمی\u200Cخواهم", "@نمی\u200Cخواهم"],
  ])("removes invisible characters from %j", (label, text) => {
    expect(editorReferenceText(label)).toBe(text);
  });

  it("cuts a long label without splitting an emoji", () => {
    const text = editorReferenceText(`${"a".repeat(119)}😀b`);

    expect(text).toBe(`@${"a".repeat(119)}😀`);
  });

  it("reads JSON that carries a nodeSize field", () => {
    const stored = {
      type: "doc",
      nodeSize: 1,
      content: [{ type: "reference", attrs: image }],
    };

    expect(readEditorReferences(stored)).toStrictEqual([image]);
  });
});
