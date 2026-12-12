// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";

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
});
