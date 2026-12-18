import { describe, expect, it } from "vite-plus/test";

import { createComposerDraft, readComposerDraft } from "./core";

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
