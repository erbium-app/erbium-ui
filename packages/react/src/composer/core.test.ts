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
  it("sends uploads as OpenCode prompt files after the text", () => {
    const photo = "https://cdn.test/a.png";

    const song = {
      type: "data",
      value: "aWQz",
      mimeType: "audio/mpeg",
    } as const;

    const notes = {
      name: "Notes",
      uri: "file:///workspace/notes.md",
    } as const;

    expect(
      composerPrompt({
        markdown: "Compare @a.png",
        attachments: [
          attachment("a.png", "image", photo),
          attachment("song.mp3", "file", song),
          attachment("notes.md", "file", notes),
          // A host reference has no result: the host maps it, or it is left out.
          { ...attachment("image-1", "image", null), scope: "chat" },
        ],
      })
    ).toStrictEqual({
      files: [
        { name: "a.png", uri: "https://cdn.test/a.png" },
        {
          name: "song.mp3",
          uri: "data:audio/mpeg;base64,aWQz",
        },
        { name: "Notes", uri: "file:///workspace/notes.md" },
      ],
      text: "Compare @a.png",
    });
  });

  it("maps host references and other results through source", () => {
    expect(
      composerPrompt(
        {
          markdown: "   ",
          attachments: [
            { ...attachment("image-1", "image", null), scope: "chat" },
          ],
        },
        ({ id }) => ({ type: "url", value: `https://cdn.test/${id}.svg` })
      )
    ).toStrictEqual({
      files: [{ name: "image-1", uri: "https://cdn.test/image-1.svg" }],
      text: "   ",
    });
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
