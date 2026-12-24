import { componentReference } from "@erbium/content/markdown";
import {
  showcaseExampleControls,
  showcaseUsageSource,
} from "@erbium/showcase/docs/metadata";
import matter from "gray-matter";
import { changelogMarkdown } from "virtual:docs-catalog";
import nativeDocuments from "virtual:docs-native";

import { installation } from "@/build/content/install";
import { ogPageForRoute } from "@/build/seo/og-pages";
import {
  components,
  guides,
  isInstallable,
  nativePages,
} from "@/content/catalog";
import { compileMarkdown, headingsFor } from "@/content/markdown.server";

import surfaces from "@ui/src/styles/surfaces.css?raw";
import theme from "@ui/src/styles/theme.css?raw";

const documents = import.meta.glob<string>(
  "../../../../../packages/content/**/*.md",
  {
    eager: true,
    query: "?raw",
    import: "default",
  }
);
const document = (file: string) => {
  const raw = documents[`../../../../../packages/content/${file}.md`];
  if (!raw) throw new Error(`Missing content: ${file}`);
  const { data, content } = matter(raw);
  return {
    title: String(data.title ?? ""),
    description: String(data.description ?? ""),
    tree: compileMarkdown(
      file === "changelog" ? `${content}\n\n${changelogMarkdown}` : content
    ),
  };
};

/** A React Native page. Everything on it is in its Markdown. */
const nativePage = (path: string) => {
  const page = nativePages.find((item) => item.href === path);
  if (page === undefined) return null;
  const tree = compileMarkdown(nativeDocuments[path] ?? "");
  return {
    title: page.title,
    description: page.description,
    tree,
    path,
    name: page.name,
    section: page.section,
    headings: headingsFor(tree),
    installation: undefined,
    reference: undefined,
    sourceUrl:
      page.source === undefined
        ? undefined
        : `https://github.com/erbium-app/erbium-ui/tree/main/${page.source}`,
    image: ogPageForRoute(path).imagePath,
    colorSources: [],
    variants: [],
    exampleSources: {},
  };
};

export const getPage = async (path: string) => {
  const native = nativePage(path);
  if (native !== null) return native;
  const component = components.find((item) => item.href === path);
  const guide = guides.find((item) => item.href === path);
  const file = component ? component.file : guide?.file;
  // @erbium-ui/react pages document code and API: no showcase examples or component references.
  const primitive = component?.kind === "primitive";
  const section = component?.section ?? guide?.section;
  if (file === undefined || section === undefined) return null;
  const content = document(file);
  const headings = headingsFor(content.tree);
  const exampleName = primitive
    ? ""
    : (component?.name ?? guide?.example?.name ?? "");
  const exampleSlug = guide?.example?.slug;
  const examples = (
    exampleName === "" ? [] : await showcaseExampleControls(exampleName)
  ).filter(
    (example) => exampleSlug === undefined || example.slug === exampleSlug
  );
  const page = {
    ...content,
    path,
    name: component?.name ?? "",
    section,
    headings,
    installation:
      component && isInstallable(component)
        ? installation(component.name)
        : undefined,
    reference:
      component && !primitive ? componentReference(component.name) : undefined,
    sourceUrl: primitive
      ? `https://github.com/erbium-app/erbium-ui/tree/main/packages/react/src/${component.name}`
      : component?.files[0]
        ? `https://github.com/erbium-app/erbium-ui/blob/main/packages/ui/${component.files[0].path}`
        : undefined,
    image: ogPageForRoute(path).imagePath,
    colorSources: component?.name === "colors" ? colorExamples() : [],
    variants: examples.map((example) => ({
      name: exampleName,
      exportName: example.exportName,
      slug: example.slug,
      files: example.usage,
      title: example.title,
      anchor: headings.some((heading) => heading.id === example.slug)
        ? `example-${example.slug}`
        : example.slug,
      args: example.args,
      argTypes: example.argTypes,
      tree: document(`components/${exampleName}/${example.slug}`).tree,
    })),
    // Examples share local files. Ship each source once per page.
    exampleSources: Object.fromEntries(
      examples.flatMap((example) =>
        example.usage.map((file) => [file, showcaseUsageSource(file)] as const)
      )
    ),
  };
  return page;
};

export type DocPage = NonNullable<Awaited<ReturnType<typeof getPage>>>;

const colorExamples = () => {
  const block = (source: string, selector: string) => {
    const start = source.indexOf(`${selector} {`);
    return source.slice(start, source.indexOf("\n}", start) + 2);
  };
  const entries = [
    {
      id: "light-colors",
      title: "Light colors",
      appearance: "light",
      source: block(theme, ":root"),
    },
    {
      id: "dark-colors",
      title: "Dark colors",
      appearance: "dark",
      source: block(theme, ".dark"),
    },
    {
      id: "surface-colors",
      title: "Surface colors",
      appearance: "",
      source: `${block(surfaces, ":root")}\n\n${block(surfaces, ".dark")}`,
    },
    {
      id: "tailwind-mappings",
      title: "Tailwind mappings",
      appearance: "",
      source: `${block(theme, "@theme inline")}\n\n${block(surfaces, "@theme inline")}`,
    },
  ];
  return entries.map((entry) => ({
    ...entry,
    colors: [
      ...new Set(
        Array.from(
          entry.source.matchAll(/:\s*(oklch\([^;]+\))\s*;/g),
          ([, color]) => color
        )
      ),
    ],
  }));
};
