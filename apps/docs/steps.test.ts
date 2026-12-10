import { describe, expect, it } from "vite-plus/test";

import { compileMarkdown, headingsFor } from "./src/content/markdown.server.ts";
import { withoutStepMarkers } from "./src/content/steps.ts";

const start = "<!-- ::start:steps -->";
const end = "<!-- ::end:steps -->";

const guide = `## Set up

${start}

### Install

Run it.

#### With npm

### Use

${end}

## Next
`;

describe("steps in Markdown", () => {
  it("starts a step at each of the block's highest headings", () => {
    const steps = compileMarkdown(guide).children.find(
      (node) => node.type === "component"
    );

    expect(
      steps?.children.map((step) =>
        step.type === "component" ? step.children.map(({ type }) => type) : null
      )
    ).toStrictEqual([["heading", "paragraph", "heading"], ["heading"]]);
  });

  it("keeps the steps' headings in the table of contents", () => {
    expect(
      headingsFor(compileMarkdown(guide)).map(({ id }) => id)
    ).toStrictEqual(["set-up", "install", "use", "next"]);
  });

  it("rejects a block without an end, or with text before its first step", () => {
    expect(() => compileMarkdown(`${start}\n\n### Install\n`)).toThrow(
      "end marker"
    );
    expect(() =>
      compileMarkdown(`${start}\n\nFirst.\n\n### Install\n\n${end}\n`)
    ).toThrow("first step's heading");
  });

  it("leaves plain headings for agents", () => {
    expect(withoutStepMarkers(guide)).toBe(
      "## Set up\n\n### Install\n\nRun it.\n\n#### With npm\n\n### Use\n\n## Next\n"
    );
  });
});
