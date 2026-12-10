import type { MarkdownDocument } from "@tanstack/markdown";
import { autolinksExtension } from "@tanstack/markdown/extensions/autolinks";
import { collectMarkdownHeadings } from "@tanstack/markdown/extensions/headings";
import { parseMarkdown } from "@tanstack/markdown/parser";
import GithubSlugger from "github-slugger";

import { stepsExtension } from "./steps.ts";

export const compileMarkdown = (markdown: string) => {
  const slugger = new GithubSlugger();

  return parseMarkdown(markdown, {
    extensions: [autolinksExtension(), stepsExtension()],
    headingIds: (text) => slugger.slug(text),
  });
};

export const headingsFor = (document: MarkdownDocument) =>
  collectMarkdownHeadings(document).flatMap((heading) =>
    heading.level === 2 || heading.level === 3
      ? [{ depth: heading.level, id: heading.id, title: heading.text }]
      : []
  );
