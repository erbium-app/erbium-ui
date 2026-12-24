import { documentationSections } from "@erbium/content/taxonomy";
import { components, guides, nativePages } from "virtual:docs-catalog";

export { components, guides, nativePages } from "virtual:docs-catalog";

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

/** The React Native documentation, which has a sidebar of its own. */
export const nativeNavigationGroups = [
  ...new Set(nativePages.map(({ section }) => section)),
].map((title) => ({
  items: nativePages.filter(({ section }) => section === title),
  title,
}));

export const nativeHome = "/docs/native";

export const isNativeRoute = (route: string) =>
  `${route}/`.startsWith(`${nativeHome}/`);

const counterparts = new Map(
  nativePages.flatMap(({ counterpart, href }) =>
    counterpart === undefined
      ? []
      : [
          [href, counterpart],
          [counterpart, href],
        ]
  )
);

/** The page about the same thing on the other platform, if both have one. */
export const counterpartOf = (route: string) => counterparts.get(route);
