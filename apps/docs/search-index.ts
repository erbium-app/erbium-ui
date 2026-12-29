/*
 * What the search palette reads: the prose of every page, split at its headings, so a result can
 * open the page at the place that matched. Code is left out; it would match nearly everything.
 */
import { existsSync, readFileSync } from "node:fs";

import showcaseManifest from "@erbium/showcase/manifest" with { type: "json" };
import type { BlockNode, InlineNode } from "@tanstack/markdown";
import matter from "gray-matter";

import { compileMarkdown, headingsFor } from "./src/content/markdown.server";
import type { SearchIndex, SearchSection } from "./src/content/search";

const content = new URL("../../packages/content/", import.meta.url);

type Node = BlockNode | InlineNode;

const textOf = (node: Node): string => {
  if (node.type === "text" || node.type === "inlineCode") {
    return node.value;
  }

  if (node.type === "list" || node.type === "footnotes") {
    return node.items.map((item) => textIn(item.children, " ")).join(" ");
  }

  if (node.type === "table") {
    return [node.header, ...node.rows]
      .flat()
      .map((cell) => textIn(cell.children))
      .join(" ");
  }

  if (node.type === "break") {
    return " ";
  }

  return "children" in node ? textIn(node.children) : "";
};

const textIn = (nodes: readonly Node[], separator = "") =>
  nodes.map(textOf).join(separator);

// Steps wrap their headings in components, which the sections read through.
const flatten = (nodes: readonly BlockNode[]): BlockNode[] =>
  nodes.flatMap((node) =>
    node.type === "component" ? flatten(node.children) : [node]
  );

/** A page's prose by heading. What comes before the first one has no `id`. */
export const markdownSections = (markdown: string): SearchSection[] => {
  const document = compileMarkdown(markdown);

  // Only these are links in the page; a deeper heading reads as part of the one above it.
  const linked = new Set(headingsFor(document).map(({ id }) => id));
  const sections: SearchSection[] = [{ id: "", text: "", title: "" }];

  for (const node of flatten(document.children)) {
    if (
      node.type === "heading" &&
      node.id !== undefined &&
      linked.has(node.id)
    ) {
      sections.push({ id: node.id, text: "", title: textIn(node.children) });
    } else {
      const section = sections.at(-1);
      const text = textOf(node).replaceAll(/\s+/gu, " ").trim();

      if (section && text !== "") {
        section.text = `${section.text} ${text}`.trim();
      }
    }
  }

  return sections.filter(({ text, title }) => text !== "" || title !== "");
};

const documentAt = (file: string) =>
  matter(readFileSync(new URL(`${file}.md`, content), "utf-8"));

/** The examples of a page, which it shows under their own titles. */
const exampleSections = (
  name: string,
  headings: readonly SearchSection[]
): SearchSection[] =>
  (
    showcaseManifest.find((entry) => entry.name === name)?.variants ?? []
  ).flatMap(({ slug, title }) => {
    const file = `components/${name}/${slug}`;

    // Both stand for the page as a whole.
    const isUntitled = slug === "overview" || slug === "playground";

    if (isUntitled || !existsSync(new URL(`${file}.md`, content))) {
      return [];
    }

    return [
      {
        // As `getPage` names it, clear of a heading with the same one.
        id: headings.some(({ id }) => id === slug) ? `example-${slug}` : slug,
        text: markdownSections(documentAt(file).content)
          .map((section) => `${section.title} ${section.text}`.trim())
          .join(" "),
        title,
      },
    ];
  });

interface IndexedPage {
  /** The Markdown file under packages/content, without its extension. */
  file: string;
  href: string;
  /** The showcase whose examples the page shows. */
  showcase?: string;
}

/** The index of the web's pages, read from their files, and the native ones, already text. */
export const searchIndex = (
  pages: readonly IndexedPage[],
  documents: Readonly<Record<string, string>>
): SearchIndex =>
  Object.fromEntries([
    ...pages.map(({ file, href, showcase }) => {
      const sections = markdownSections(documentAt(file).content);

      return [
        href,
        showcase === undefined
          ? sections
          : [...sections, ...exampleSections(showcase, sections)],
      ] as const;
    }),
    ...Object.entries(documents).map(
      ([href, markdown]) => [href, markdownSections(markdown)] as const
    ),
  ]);
