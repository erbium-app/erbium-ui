import { describe, expect, it } from "vite-plus/test";

import type { ComposerContentSource } from "./core";
import {
  composerContentParts,
  createComposerDraft,
  fileContentSource,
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
  result: ComposerContentSource | null
): Parameters<typeof composerContentParts>[0]["attachments"][number] => ({
  label: id,
  scope: "prompt",
  id,
  kind,
  result,
});

describe(composerContentParts, () => {
  it("sends uploads that carry a content source as TanStack AI parts after the text", () => {
    const photo = { type: "url", value: "https://cdn.test/a.png" } as const;

    const song = {
      type: "data",
      value: "aWQz",
      mimeType: "audio/mpeg",
    } as const;

    const notes = {
      type: "file",
      value: "file_1",
      provider: "openai",
    } as const;

    expect(
      composerContentParts({
        markdown: "Compare @a.png",
        attachments: [
          attachment("a.png", "image", photo),
          attachment("song.mp3", "file", song),
          attachment("notes.md", "file", notes),
          // A host reference has no result: the host maps it, or it is left out.
          { ...attachment("image-1", "image", null), scope: "chat" },
        ],
      })
    ).toStrictEqual([
      { type: "text", content: "Compare @a.png" },
      { type: "image", id: "a.png", source: photo },
      { type: "audio", id: "song.mp3", source: song },
      { type: "document", id: "notes.md", source: notes },
    ]);
  });

  it("maps host references and other results through source", () => {
    expect(
      composerContentParts(
        {
          markdown: "   ",
          attachments: [
            { ...attachment("image-1", "image", null), scope: "chat" },
          ],
        },
        ({ id }) => ({ type: "url", value: `https://cdn.test/${id}.svg` })
      )
    ).toStrictEqual([
      {
        type: "image",
        id: "image-1",
        source: { type: "url", value: "https://cdn.test/image-1.svg" },
      },
    ]);
  });
});

describe(fileContentSource, () => {
  it("inlines a file as base64 with its type", async () => {
    await expect(
      fileContentSource(new File(["hi"], "a.txt", { type: "text/plain" }))
    ).resolves.toStrictEqual({
      type: "data",
      value: "aGk=",
      mimeType: "text/plain",
    });
  });
});
