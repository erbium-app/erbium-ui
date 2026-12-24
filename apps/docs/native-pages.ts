/*
 * The documentation of the React Native packages. Its pages are Markdown from end to end: the prose
 * in packages/content/native, then the install command, the examples of apps/native as they are
 * written there, and the API read from the source. The site and the `.md` files print the same text.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import matter from "gray-matter";

import { componentApi, primitiveApi } from "./native-api";
import type { CatalogEntry, NativePage } from "./native-types";

const root = path.resolve(import.meta.dirname, "../..");
const content = path.join(root, "packages/content/native");
const examples = path.join(root, "apps/native/src/examples");
const primitives = path.join(root, "packages/react-native/src");

const folders = (directory: string) =>
  readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory() && entry.name !== "internal" ? [entry.name] : []
    )
    .toSorted((left, right) => left.localeCompare(right, "en"));

const readDocument = (file: string) =>
  matter(readFileSync(path.join(content, `${file}.md`), "utf-8"));

const base = "/docs/native";

/** The pages that are not about one component, and the web page that says the same. */
const guides = [
  { counterpart: "/", file: "index", href: base },
  {
    counterpart: "/docs/installation",
    file: "installation",
    href: `${base}/installation`,
  },
  { file: "theming", href: `${base}/theming` },
  {
    counterpart: "/docs/changelog",
    file: "changelog",
    href: `${base}/changelog`,
  },
];

const nativePage = (
  page: Omit<NativePage, "counterpart" | "description" | "title">,
  counterpart: string | undefined
): NativePage => {
  const { data } = readDocument(page.file);

  return {
    ...page,
    counterpart,
    description: String(data.description),
    title: String(data.title),
  };
};

/** Every page, in the order of the sidebar. `web` tells which have a page about the same thing. */
export const nativePages = (web: readonly CatalogEntry[]): NativePage[] => {
  const counterpart = (kind: string, name: string) =>
    web.find((page) => page.kind === kind && page.name === name)?.href;

  return [
    ...guides.map(({ counterpart: other, file, href }) =>
      nativePage(
        { kind: "guide", name: file, section: "React Native", file, href },
        other
      )
    ),
    ...folders(examples).map((name) =>
      nativePage(
        {
          file: `components/${name}`,
          href: `${base}/components/${name}`,
          kind: "component",
          section: "Components",
          source: `packages/ui-native/src/components/${name}.tsx`,
          name,
        },
        counterpart("component", name) ??
          counterpart("provider", name) ??
          counterpart("utility", name)
      )
    ),
    nativePage(
      {
        file: "primitives/index",
        href: `${base}/primitives`,
        kind: "guide",
        name: "primitives",
        section: "@erbium-ui/react-native",
      },
      "/docs/react"
    ),
    ...folders(primitives).map((name) =>
      nativePage(
        {
          file: `primitives/${name}`,
          href: `${base}/primitives/${name}`,
          kind: "primitive",
          section: "@erbium-ui/react-native",
          source: `packages/react-native/src/${name}`,
          name,
        },
        counterpart("primitive", name)
      )
    ),
  ];
};

/** The files a page is made of, for the dev server to watch. */
export const nativeFiles = ({ file, kind, name, source }: NativePage) => {
  const own = path.join(content, `${file}.md`);

  if (source === undefined) {
    return [own];
  }

  const code = path.join(root, source);

  return kind === "component"
    ? [own, code, ...exampleFiles(name)]
    : [
        own,
        ...["index.tsx", "index.ts"].flatMap((entry) => {
          const module = path.join(code, entry);

          return existsSync(module) ? [module] : [];
        }),
      ];
};

const exampleFiles = (name: string) =>
  readdirSync(path.join(examples, name))
    .toSorted()
    .map((file) => path.join(examples, name, file));

const titleOf = (file: string) => {
  const words = path.basename(file, ".tsx").replaceAll("-", " ");

  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** An example's source as it reads in an app that installed its components. */
const installedSource = (file: string) =>
  readFileSync(file, "utf-8")
    .replaceAll("@erbium/ui-native/components/", "@/components/ui/")
    .replaceAll("@erbium/ui-native/lib/", "@/lib/")
    .trim();

const fenced = (language: string, code: string) =>
  `\`\`\`${language}\n${code}\n\`\`\``;

const componentSections = (name: string) => {
  const files = exampleFiles(name);

  return [
    "## Installation",
    fenced("sh", `bunx erbium add ${name}`),
    `The first time, [set up your app](${base}/installation).`,
    files.length === 1 ? "## Example" : "## Examples",
    ...files.flatMap((file) => [
      ...(files.length === 1 ? [] : [`### ${titleOf(file)}`]),
      fenced("tsx", installedSource(file)),
    ]),
    "## API",
    componentApi(name),
  ];
};

/** A page's whole text, without its title. */
export const nativeMarkdown = (page: NativePage, changelog: string) => {
  const sections = [readDocument(page.file).content.trim()];

  if (page.file === "changelog") {
    sections.push(changelog);
  } else if (page.kind === "component") {
    sections.push(...componentSections(page.name));
  } else if (page.kind === "primitive") {
    sections.push("## API", primitiveApi(page.name));
  }

  return sections.filter(Boolean).join("\n\n");
};
