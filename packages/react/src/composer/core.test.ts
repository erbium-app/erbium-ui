import { describe, expect, it } from "vite-plus/test";

import type { ComposerFileSource } from "./core";
import {
  composerPrompt,
  createComposerDraft,
  fileDataUri,
  readComposerDraft,
} from "./core";

const document = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "hi" }] }],
};

describe(readComposerDraft, () => {
  it("reads a draft of the current version", () => {
    expect(
      readComposerDraft(structuredClone(createComposerDraft(document)))
    ).toStrictEqual({
      version: 1,
      document,
    });
  });

  it("ignores a stale version, a missing document and other values", () => {
    for (const value of [
      { version: 0, document },
      { version: 2, document },
      { version: 1 },
      { version: 1, document: { type: "paragraph" } },
      { version: 1, document: [document] },
      "draft",
      null,
      undefined,
    ]) {
      expect(readComposerDraft(value)).toBeNull();
    }
  });
});

const attachment = (
  id: string,
  kind: string,
  result: ComposerFileSource | null
): Parameters<typeof composerPrompt>[0]["attachments"][number] => ({
  label: id,
  scope: "prompt",
  id,
  kind,
  result,
});

describe(composerPrompt, () => {
  it("sends only authorized file references", () => {
    const image = { fileId: "f", bytes: 3, mediaType: "image/png" };

    expect(
      composerPrompt({
        markdown: "Look",
        attachments: [attachment("photo", "image", image)],
      })
    ).toStrictEqual({ text: "Look", images: [image] });
    expect(() =>
      composerPrompt({
        markdown: "Look",
        attachments: [attachment("photo", "image", null)],
      })
    ).toThrow("Upload an image");
  });

  it("leaves out a prompt with no files", () => {
    expect(
      composerPrompt({ markdown: "Hello", attachments: [] })
    ).toStrictEqual({ text: "Hello" });
  });
});

describe(fileDataUri, () => {
  it("inlines a file as a base64 data URI with its type", async () => {
    await expect(
      fileDataUri(new File(["hi"], "a.txt", { type: "text/plain" }))
    ).resolves.toBe("data:text/plain;base64,aGk=");
  });
});
