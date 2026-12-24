/// <reference types="node" />

/*
 * Builds the registry of the native components, served at `/r/native/{name}.json`. Items have the
 * same names and import aliases as the web's, so the shadcn and Erbium CLIs install them the same
 * way; a project picks its platform by the registry it points at.
 */
import { mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const packageRoot = path.dirname(import.meta.dirname);
const sourceRoot = path.join(packageRoot, "src");
const output = path.join(packageRoot, "public/r");

/** @typedef {{ path: string, target: string, type: string, content: string }} RegistryFile */

/**
 * @typedef {object} RegistryItem
 * @property {string} name - The item name.
 * @property {string} type - The shadcn registry item type.
 * @property {string} title - The display title.
 * @property {string} description - What the item is.
 * @property {string[]} [dependencies] - npm packages the item imports.
 * @property {string[]} [registryDependencies] - Registry items the item imports.
 * @property {RegistryFile[]} files - The item's source files.
 */

/**
 * @param {string} file - A path from this package.
 * @returns {Promise<any>} The parsed file.
 */
const readJson = async (file) =>
  JSON.parse(await readFile(path.join(packageRoot, file), "utf-8"));

const [manifest, root, fonts, icons, primitives] = await Promise.all(
  [
    "package.json",
    "../../package.json",
    "../fonts/package.json",
    "../icons/package.json",
    "../react-native/package.json",
  ].map(readJson)
);

/* Workspace packages that are on npm, at the version this registry is built against. */
const published = new Map(
  [fonts, icons, primitives].map(({ name, version }) => [
    name,
    `${name}@^${version}`,
  ])
);

/*
 * Packages with native code. Expo pins one version of each per SDK, so an item asks only for the
 * oldest that has what it calls, and never moves a project off the version its SDK chose.
 */
const nativePackages = new Map([
  ["@swmansion/react-native-bottom-sheet", ">=1.1.0"],
  ["react-native-reanimated", ">=4.1.0"],
  ["react-native-svg", ">=15.12.0"],
  ["react-native-worklets", ">=0.5.0"],
]);

/* Every React Native project has them. */
const assumed = new Set(["react", "react-native"]);

/**
 * @param {string} name - An npm package an item imports.
 * @returns {string} The name with the range an install of it needs.
 */
const dependencySpec = (name) => {
  const own = published.get(name);

  if (own !== undefined) {
    return own;
  }

  const range = nativePackages.get(name);

  if (range !== undefined) {
    return `${name}@${range}`;
  }

  const version =
    root.workspaces.catalogs.native[name] ?? root.workspaces.catalog[name];

  if (version === undefined || manifest.dependencies[name] === undefined) {
    throw new Error(
      `${name} needs a version in the catalog and in dependencies.`
    );
  }

  return /^\d/u.test(version) ? `${name}@^${version}` : `${name}@${version}`;
};

/**
 * @param {string} specifier - A bare import specifier.
 * @returns {string} The npm package it names.
 */
const packageName = (specifier) =>
  specifier
    .split("/")
    .slice(0, specifier.startsWith("@") ? 2 : 1)
    .join("/");

/**
 * @param {string} name - A kebab-case item name.
 * @returns {string} The name as a sentence starts.
 */
const titleOf = (name) =>
  name
    .split("-")
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(" ");

/**
 * @param {string} left - A string.
 * @param {string} right - Another.
 * @returns {number} Their order.
 */
const byName = (left, right) => left.localeCompare(right, "en");

/* The formatter puts every import's end on a line that starts with `import`, `export` or `}`. */
const importSpecifier =
  /^(?:import |export |\} from )(?:[^"\n]* from )?"(?<specifier>[^"]+)";$/gmu;

/*
 * A consuming package exports `lib/*` as `.ts` files and components as `.tsx`, the shadcn monorepo
 * layout, so a file with the other extension would not resolve once installed.
 */
const kinds = [
  {
    alias: "ui",
    directory: "components",
    extension: ".tsx",
    type: "registry:ui",
  },
  { alias: "lib", directory: "lib", extension: ".ts", type: "registry:lib" },
];

/* The project may have a `lib/utils` of its own. */
const installedName = new Map([["lib/utils", "lib/erbium-utils"]]);

const sources = await Promise.all(
  kinds.map(async (kind) => {
    const files = await readdir(path.join(sourceRoot, kind.directory));

    return files
      .filter((file) => !file.includes(".test."))
      .map((file) => {
        if (path.extname(file) !== kind.extension) {
          throw new Error(
            `src/${kind.directory}/${file} must be a ${kind.extension} file.`
          );
        }

        const name = path.basename(file, kind.extension);
        const module = `${kind.directory}/${name}`;
        const installed = installedName.get(module) ?? module;

        return {
          ...kind,
          file,
          module,
          name,
          target: installed.replace(kind.directory, kind.alias),
        };
      });
  })
);

const modules = new Map(
  sources.flat().map((source) => [source.module, source])
);

if (new Set(sources.flat().map(({ name }) => name)).size !== modules.size) {
  throw new Error(
    "A component and a lib file share a name, so one item would hide the other."
  );
}

const items = await Promise.all(
  [...modules.values()].map(async (source) => {
    const { directory, extension, file, name, target, type } = source;

    let content = await readFile(
      path.join(sourceRoot, directory, file),
      "utf-8"
    );

    const registryDependencies = new Set();
    const dependencies = new Set();

    for (const { groups } of content.matchAll(importSpecifier)) {
      const { specifier = "" } = groups ?? {};

      const isInternal =
        specifier.startsWith("#") || specifier.startsWith("./");

      if (isInternal) {
        const internal = modules.get(
          specifier.startsWith("#")
            ? specifier.slice(1)
            : `${directory}/${specifier.slice(2)}`
        );

        if (internal === undefined) {
          throw new Error(`Unresolved import ${specifier} in ${name}.`);
        }

        registryDependencies.add(`@erbium/${internal.name}`);
        content = content.replaceAll(
          `"${specifier}"`,
          `"@/registry/erbium/${internal.target}"`
        );
      } else if (!assumed.has(packageName(specifier))) {
        dependencies.add(dependencySpec(packageName(specifier)));
      }
    }

    // Reanimated's Babel plugin moves its worklets to this package at build time.
    if (content.includes("react-native-reanimated")) {
      dependencies.add(dependencySpec("react-native-worklets"));
    }

    /** @type {RegistryItem} */
    const item = {
      description: `Erbium ${name.replaceAll("-", " ")} for React Native.`,
      files: [
        {
          content,
          path: `src/${directory}/${file}`,
          target: `@${target}${extension}`,
          type,
        },
      ],
      name,
      title: titleOf(name),
      type,
    };

    if (dependencies.size > 0) {
      item.dependencies = [...dependencies].toSorted(byName);
    }

    if (registryDependencies.size > 0) {
      item.registryDependencies = [...registryDependencies].toSorted(byName);
    }

    return item;
  })
);

const styleFiles = await readdir(path.join(sourceRoot, "styles"));

items.push({
  dependencies: ["@erbium-ui/fonts", "tailwindcss", "uniwind"].map(
    dependencySpec
  ),
  description: "Erbium theme, text roles, sizes and surfaces for Uniwind.",
  files: await Promise.all(
    styleFiles.toSorted(byName).map(async (file) => ({
      content: await readFile(path.join(sourceRoot, "styles", file), "utf-8"),
      path: `src/styles/${file}`,
      target: `~/src/styles/${file}`,
      type: "registry:file",
    }))
  ),
  name: "styles",
  title: "Styles",
  type: "registry:item",
});

items.sort((left, right) => byName(left.name, right.name));

/**
 * Leaves a current file alone, so a rebuild touches nothing that something else is reading.
 * @param {string} file - The destination.
 * @param {unknown} value - The JSON value.
 */
const writeJson = async (file, value) => {
  const text = `${JSON.stringify(value, null, 2)}\n`;
  const current = await readFile(file, "utf-8").catch(() => "");

  if (current !== text) {
    await writeFile(file, text);
  }
};

const registry = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  homepage: "https://ui.erbium.app/docs/native",
  name: "erbium",
};

await mkdir(output, { recursive: true });

await Promise.all([
  writeJson(path.join(output, "registry.json"), { ...registry, items }),
  ...items.map(async (item) => {
    await writeJson(path.join(output, `${item.name}.json`), {
      $schema: "https://ui.shadcn.com/schema/registry-item.json",
      ...item,
    });
  }),
]);

// A deleted source would otherwise stay in the registry.
const current = new Set([
  "registry.json",
  ...items.map(({ name }) => `${name}.json`),
]);

const written = await readdir(output);

await Promise.all(
  written
    .filter((file) => !current.has(file))
    .map(async (file) => {
      await unlink(path.join(output, file));
    })
);
