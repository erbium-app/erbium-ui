import { describe, expect, it } from "vite-plus/test";

import { pageChunks } from "./chunks.server";

const page = (content: object[]) =>
  JSON.stringify({
    pageId: "x",
    revision: 7,
    schemaVersion: 1,
    content: { type: "doc", content },
  });

const text = (value: string) => ({ type: "text", text: value });

const paragraph = (value: string) => ({
  type: "paragraph",
  content: [text(value)],
});

const heading = (level: number) => ({
  type: "heading",
  attrs: { level },
  content: [text("A")],
});

const budget = { maxTokens: 100, countTokens: (value: string) => value.length };

describe("page indexing chunks", () => {
  it("disambiguates repeated headings and keeps RTL and fenced code", () => {
    const input = page([
      heading(1),
      { type: "paragraph" },
      paragraph("سلام"),
      heading(2),
      {
        type: "codeBlock",
        attrs: { language: "ts" },
        content: [text("let x")],
      },
      heading(1),
    ]);

    const chunks = pageChunks(input, budget);

    expect(chunks.map((part) => part.headings)).toStrictEqual([
      ["A"],
      ["A", "A"],
      ["A"],
    ]);
    expect(chunks[0]?.text).toBe("A\nسلام");
    expect(chunks[1]?.markdown).toContain("```ts\nlet x\n```");
    expect(chunks[2]).toMatchObject({ pageId: "x", revision: 7, ordinal: 2 });
  });

  it("splits oversized prose without splitting emoji or overlapping citation ranges", () => {
    const input = page([paragraph("ab😀cd")]);
    const chunks = pageChunks(input, { ...budget, maxTokens: 4 });

    expect(chunks.map((part) => part.text)).toStrictEqual(["ab😀", "cd"]);
    expect(chunks.map(({ from, to }) => [from, to])).toStrictEqual([
      [0, 5],
      [5, 8],
    ]);
  });

  it("rejects an impossible budget without returning partial content", () => {
    const input = page([paragraph("A"), paragraph("😀")]);

    expect(() => pageChunks(input, { ...budget, maxTokens: 1 })).toThrow(
      /single character exceeds/u
    );
  });

  it("continues ordered list numbering when a list spans chunks", () => {
    const input = page([
      {
        type: "orderedList",
        attrs: { start: 3 },
        content: ["first", "second"].map((value) => ({
          type: "listItem",
          content: [paragraph(value)],
        })),
      },
    ]);

    expect(
      pageChunks(input, { ...budget, maxTokens: 11 }).map(
        (part) => part.markdown
      )
    ).toStrictEqual(["3. first", "4. second"]);
  });

  it("retains nested task state and skips empty pages", () => {
    const nested = {
      type: "taskList",
      content: [
        {
          type: "taskItem",
          attrs: { checked: true },
          content: [paragraph("child")],
        },
      ],
    };

    const input = page([
      {
        type: "taskList",
        content: [
          {
            type: "taskItem",
            attrs: { checked: false },
            content: [paragraph("parent"), nested],
          },
        ],
      },
    ]);

    expect(pageChunks(input, budget)[0]?.markdown).toContain("[x] child");
    expect(pageChunks(page([{ type: "paragraph" }]), budget)).toStrictEqual([]);
  });
});
