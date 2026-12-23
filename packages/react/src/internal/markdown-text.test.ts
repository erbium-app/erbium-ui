import { describe, expect, it } from "vite-plus/test";

import { isMarkdownText } from "./text-preview";

const plain = { name: "Pasted text.txt", type: "text/plain" };

describe(isMarkdownText, () => {
  it("goes by the type or the name", () => {
    expect(
      isMarkdownText("Hi", { type: "text/markdown;charset=utf-8" })
    ).toBeTruthy();
    // Some browsers give a Markdown file no type.
    expect(isMarkdownText("Hi", { name: "Notes.MD", type: "" })).toBeTruthy();
    expect(
      isMarkdownText("## Hi\n- a", { name: "a.ts", type: "" })
    ).toBeFalsy();
  });

  it.each([
    ["headings and a list", "## Plan\n\n- one\n- two"],
    ["a fence under a title", "# Fix\n\n```ts\nlet a = 1;\n```"],
    ["a table and bold text", "**Costs**\n\n| a | b |\n| --- | --- |"],
  ])("finds Markdown in a paste with %s", (_, text) => {
    expect(isMarkdownText(text, plain)).toBeTruthy();
  });

  it.each([
    ["prose", "Please fix the router.\nThen run the tests."],
    ["YAML", "# deploy\nsteps:\n- build\n- test"],
    ["Python", "# setup\ndef run(**kwargs):\n    return dict(**kwargs)"],
    ["a log", "10:01 [info] start (pid 4)\n---\n10:02 [warn] slow"],
  ])("leaves %s as it is written", (_, text) => {
    expect(isMarkdownText(text, plain)).toBeFalsy();
  });
});
