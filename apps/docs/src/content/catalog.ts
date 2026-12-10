import { documentationSections } from "@erbium/content/taxonomy";
import { components, guides } from "virtual:docs-catalog";

export { components, guides } from "virtual:docs-catalog";

export const pages = [...guides, ...components];

/** Whether a page documents a registry item. Foundations install together, as the styles. */
export const isInstallable = ({ files, kind }: (typeof components)[number]) =>
  kind !== "foundation" && files.length > 0;

const pagesIn = (title: string) =>
  pages.filter((page) => page.section === title);

// Overview and Guides keep the reading order declared in content-plugin.ts, Charts keeps the
// order in sections.json so the shared Chart page leads its types, and @erbium-ui/react keeps its overview
// first and its primitives in sections.json order. Other component sections are alphabetical.
export const navigationGroups = [
  ...["Overview", "Guides"].map((title) => ({ items: pagesIn(title), title })),
  ...documentationSections.map(({ kind, title }) => ({
    items:
      kind === "chart" || kind === "primitive"
        ? pagesIn(title)
        : pagesIn(title).toSorted((a, b) => a.title.localeCompare(b.title)),
    title,
  })),
];
