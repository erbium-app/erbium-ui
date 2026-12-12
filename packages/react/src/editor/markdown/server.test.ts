// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";

import { serializeMarkdown } from "./index";

describe("server Markdown export", () => {
  it("exports a saved section without a DOM or editor instance", () => {
    const doc = {
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Usage" }],
        },
        {
          type: "codeBlock",
          attrs: { language: "ts" },
          content: [{ type: "text", text: "const x = 1" }],
        },
      ],
    };

    expect(serializeMarkdown(doc)).toBe("## Usage\n\n```ts\nconst x = 1\n```");
  });
});
