// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";

import {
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
});
