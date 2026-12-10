import {
  installedImport,
  installPath,
  withInstalledImports,
} from "@erbium/showcase/docs/install";

interface RegistryItem {
  name: string;
  dependencies?: string[];
  registryDependencies?: string[];
  /** One file, for every item but the styles. */
  files: { target: string; content?: string }[];
}

const items = new Map(
  Object.values(
    import.meta.glob<RegistryItem>(
      [
        "../../../../../packages/ui/public/r/*.json",
        "!../../../../../packages/ui/public/r/registry.json",
      ],
      { eager: true, import: "default" }
    )
  ).map((item) => [item.name, item])
);

const itemNamed = (name: string) => {
  const item = items.get(name);

  if (item === undefined) {
    throw new Error(`Missing registry item ${name}`);
  }

  return item;
};

/** The item and everything it installs with, each once, the item first. */
const withDependencies = (name: string) => {
  const found = new Map<string, RegistryItem>();
  const queue = [name];

  for (const next of queue) {
    if (!found.has(next)) {
      const item = itemNamed(next);
      found.set(next, item);
      queue.push(
        ...(item.registryDependencies ?? []).map((dependency) =>
          dependency.replace("@erbium/", "")
        )
      );
    }
  }

  return [...found.values()];
};

/** An item's file, as it reads once installed with the default aliases. */
const installedFile = ({ files: [file], name }: RegistryItem) => {
  if (file === undefined) {
    throw new Error(`Registry item ${name} has no file`);
  }

  return {
    code: withInstalledImports(file.content ?? ""),
    path: installPath(file.target),
  };
};

/** Everything it takes to install a registry item, with the CLI or by hand. */
export const installation = (name: string) => {
  const all = withDependencies(name);
  const file = installedFile(itemNamed(name));

  return {
    command: `bunx shadcn@latest add @erbium/${name}`,
    file,
    /** What to import the item from. */
    importPath: installedImport(file.path),
    packages: [
      ...new Set(all.flatMap(({ dependencies }) => dependencies ?? [])),
    ].toSorted((a, b) => a.localeCompare(b)),
    /** Files of the items it uses. Their source is in each item's registry file. */
    shared: all
      .filter((item) => item.name !== name)
      .map((item) => {
        const { code, path } = installedFile(item);

        return {
          item: item.name,
          lines: code.trimEnd().split("\n").length,
          path,
        };
      })
      .toSorted((a, b) => a.path.localeCompare(b.path)),
  };
};

export type Installation = ReturnType<typeof installation>;

/** The installable items, for checks. Styles install once, from the installation guide. */
export const installableItems = [...items.keys()].filter(
  (name) => name !== "styles"
);

/** The same steps as Markdown, for agents. */
export const installationMarkdown = (name: string, site: string) => {
  const { command, file, importPath, packages, shared } = installation(name);

  const steps = [
    ...(packages.length === 0
      ? []
      : [
          `Install the packages:\n\n   \`\`\`sh\n   bun add ${packages.join(" ")}\n   \`\`\``,
        ]),
    `Set up the styles and icon sprite once, as the [installation guide](${site}/docs/installation.md) describes.`,
    `Copy each file from \`files[].content\` in its registry item to its path under \`src/\`:\n\n${[
      { item: name, path: file.path },
      ...shared,
    ]
      .map(({ item, path }) => `   - \`${path}\`: ${site}/r/ui/${item}.json`)
      .join("\n")}`,
    "Registry source imports from `@/registry/erbium/…`. Point those imports at the paths above through your own aliases, without `.js` or `.jsx`.",
  ];

  return [
    "## Installation",
    `\`\`\`sh\n${command}\n\`\`\``,
    `Import from \`${importPath}\`.`,
    "To install by hand:",
    steps.map((step, index) => `${String(index + 1)}. ${step}`).join("\n\n"),
  ].join("\n\n");
};
