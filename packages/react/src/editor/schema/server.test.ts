// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";

import { pageBlocks } from "#editor/blocks/index";

import { readBlockDocument } from "./index";

describe("server document schema", () => {
  it("reads a page without an editor view", () => {
    expect(
      readBlockDocument({
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Title" }] },
        ],
      }).textContent
    ).toBe("Title");
  });

  it.each([
    { type: "paragraph" },
    { type: "doc", content: [{ type: "unknown" }] },
    { type: "doc", content: [{ type: "text", text: "invalid" }] },
  ])("refuses invalid roots and content %j", (input) => {
    expect(() => readBlockDocument(input)).toThrow(
      /Expected|Unknown node|Invalid content/u
    );
  });

  it("reads page blocks only when they are passed", () => {
    const page = {
      type: "doc",
      content: [
        {
          type: "callout",
          attrs: { tone: "info" },
          content: [
            { type: "paragraph", content: [{ type: "text", text: "Read" }] },
          ],
        },
      ],
    };

    expect(readBlockDocument(page, pageBlocks).textContent).toBe("Read");
    expect(() => readBlockDocument(page)).toThrow("Unknown node type");
  });
});
