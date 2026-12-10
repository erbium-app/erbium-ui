import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import {
  documentationSections,
  documentFile,
  kindPaths,
  kindTitles,
} from "@erbium/content/taxonomy";
import matter from "gray-matter";
import type { Plugin } from "vite-plus";

import showcaseManifest from "../../packages/showcase/manifest.json" with { type: "json" };
import registry from "../../packages/ui/registry.json" with { type: "json" };
import { changelogDirectory, readChangelog } from "./changelog";
import { releaseDay, wasRecentlyUpdated } from "./src/content/release-date";

const root = new URL("../../packages/", import.meta.url);

const frontmatter = (file: string) => {
  const { data } = matter(
    readFileSync(new URL(`content/${file}.md`, root), "utf-8")
  );

  return { description: String(data.description), title: String(data.title) };
};

// Guides live at fixed routes; titles and descriptions come from their frontmatter.
const guideRoutes = [
  { file: "introduction", href: "/", section: "Overview" },
  { file: "changelog", href: "/docs/changelog", section: "Overview" },
  { file: "roadmap", href: "/docs/roadmap", section: "Overview" },
  { file: "installation", href: "/docs/installation", section: "Guides" },
  { file: "getting-started", href: "/docs/getting-started", section: "Guides" },
  { file: "cli", href: "/docs/cli", section: "Guides" },
  { file: "react/index", href: "/docs/react", section: kindTitles.primitive },
  {
    example: { name: "marker", slug: "shimmer" },
    file: "shimmer",
    href: "/docs/utilities/shimmer",
    section: "Utilities",
  },
];

/** Every documentation page. Vite config prerenders these; `virtual:docs-catalog` serves them. */
export const docsCatalog = () => ({
  components: documentationSections.flatMap((section) =>
    section.names.map((name) => ({
      ...frontmatter(documentFile(section.kind, name)),
      file: documentFile(section.kind, name),
      // Registry files belong to the styled components; @erbium-ui/react pages link their source.
      files:
        section.kind === "primitive"
          ? []
          : (registry.items
              .find((item) => item.name === name)
              ?.files?.map(({ path }) => ({ path })) ?? []),
      href: `/docs/${kindPaths[section.kind]}/${name}`,
      hasShowcase:
        section.kind !== "primitive" &&
        showcaseManifest.some(
          (entry) => entry.name === name && entry.variants.length > 0
        ),
      kind: section.kind,
      name,
      section: section.title,
    }))
  ),
  guides: guideRoutes.map((guide) => ({
    ...guide,
    ...frontmatter(guide.file),
  })),
});

/** Where each page's source lives. A class module belongs to the component it styles. */
const changelogPages = (
  components: ReturnType<typeof docsCatalog>["components"]
) =>
  components.map(({ href, kind, name, title }) => {
    if (kind === "primitive") {
      return {
        href,
        sources: [`packages/react/src/${name}/`],
        title: `${title} primitive`,
      };
    }

    return {
      href,
      sources: registry.items.flatMap((item) =>
        item.name === name || item.name === `${name}-classes`
          ? (item.files?.map(({ path }) => `packages/ui/${path}`) ?? [])
          : []
      ),
      // Editor parts share titles with the components they build on.
      title: kind === "editor" ? `${title} (editor)` : title,
    };
  });

const virtualId = "virtual:docs-catalog";
const resolvedId = `\0${virtualId}`;

export const contentPlugin = (): Plugin => {
  const light = ["theme", "surfaces"]
    .map((name) => {
      const source = readFileSync(
        new URL(`ui/src/styles/${name}.css`, root),
        "utf-8"
      );

      const start = source.indexOf(":root {");

      return source
        .slice(start, source.indexOf("\n}", start) + 2)
        .replace(":root", ".showcase-content.light");
    })
    .join("\n");

  const cache = new URL(".cache/", import.meta.url);
  mkdirSync(cache, { recursive: true });
  writeFileSync(new URL("theme.css", cache), light);

  return {
    // Watched files invalidate the catalog when edited; a new or deleted release entry is not
    // watched yet, so the folder itself reloads it.
    configureServer(server) {
      const folder = fileURLToPath(changelogDirectory);

      const reload = (file: string) => {
        const catalog = server.moduleGraph.getModuleById(resolvedId);

        if (file.startsWith(folder) && file.endsWith(".md") && catalog) {
          server.moduleGraph.invalidateModule(catalog);
          server.ws.send({ type: "full-reload" });
        }
      };

      server.watcher.add(folder);
      server.watcher.on("add", reload);
      server.watcher.on("unlink", reload);
    },
    load: {
      filter: { id: /^\0virtual:docs-catalog$/u },
      handler() {
        const { components, guides } = docsCatalog();

        const { changed, files, markdown, version } = readChangelog(
          changelogPages(components)
        );

        // The catalog reads these files directly; watching them puts them in the module
        // graph, so an edit invalidates the catalog like any other import.
        for (const file of [
          ...components.map((component) => `content/${component.file}.md`),
          ...guides.map((guide) => `content/${guide.file}.md`),
          "ui/registry.json",
        ]) {
          this.addWatchFile(fileURLToPath(new URL(file, root)));
        }

        for (const file of files) {
          this.addWatchFile(fileURLToPath(file));
        }

        const builtOn = releaseDay(Date.now());
        const recent: Record<string, number[]> = {};

        // Only what can still carry the sidebar dot when this build is served.
        for (const { date, href } of changed) {
          const day = releaseDay(Date.parse(date));
          const days = recent[href] ?? [];

          if (wasRecentlyUpdated(day, builtOn) && !days.includes(day)) {
            recent[href] = [...days, day];
          }
        }

        const releases = { changed: recent, builtOn, version };

        return `export const releases = ${JSON.stringify(releases)};\nexport const changelogMarkdown = ${JSON.stringify(markdown)};\nexport const components = ${JSON.stringify(components)};\nexport const guides = ${JSON.stringify(guides)};`;
      },
    },
    name: "erbium:start-content",
    resolveId: {
      filter: { id: /^virtual:docs-catalog$/u },
      handler: () => resolvedId,
    },
  };
};
