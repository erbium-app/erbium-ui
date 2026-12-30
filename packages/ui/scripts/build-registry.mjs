import {
  mkdir,
  readFile,
  readdir,
  stat,
  unlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";

/** @typedef {"registry:ui" | "registry:block" | "registry:component" | "registry:hook" | "registry:lib"} SourceType */
/** @typedef {{ path: string, target: string, type: string }} RegistryFile */

/**
 * @typedef {object} RegistryItem
 * @property {string} name - The item name.
 * @property {string} type - The shadcn registry item type.
 * @property {string} title - The display title.
 * @property {string} description - The item description.
 * @property {string[]} [dependencies] - npm packages the item imports.
 * @property {string[]} [registryDependencies] - Registry items the item imports.
 * @property {RegistryFile[]} files - The item's source files.
 */

const packageRoot = path.dirname(import.meta.dirname);
const sourceRoot = path.join(packageRoot, "src");
const fontPackageRoot = path.join(packageRoot, "..", "fonts");
const fontsPackage = "@erbium-ui/fonts";

/**
 * Writes a JSON file unless it already holds the value, so a rebuild of a current registry
 * touches nothing that a parallel build or dev server is reading.
 * @param {string} file - The destination path.
 * @param {unknown} value - The JSON value.
 * @returns {Promise<void>} Settles once the file holds the value.
 */
const writeJson = async (file, value) => {
  const actual = await readFile(file, "utf-8").catch(() => "null");

  /** @type {unknown} */
  const parsed = JSON.parse(actual);

  if (JSON.stringify(parsed) !== JSON.stringify(value)) {
    await writeFile(file, `${JSON.stringify(value, null, 2)}\n`);
  }
};

/**
 * @param {unknown} value - A parsed JSON value.
 * @param {string} key - A property name.
 * @returns {string[]} The keys of the object at that property, or none.
 */
const keysAt = (value, key) => {
  if (!(value instanceof Object)) {
    return [];
  }

  /** @type {[string, unknown][]} */
  const fields = Object.entries(value);
  const field = fields.find(([name]) => name === key)?.[1];

  return field instanceof Object ? Object.keys(field) : [];
};

/** @type {unknown} */
const packageJson = JSON.parse(
  await readFile(path.join(packageRoot, "package.json"), "utf-8")
);

const dependencies = new Set([
  ...keysAt(packageJson, "dependencies"),
  ...keysAt(packageJson, "peerDependencies"),
]);

/**
 * @param {unknown} value - A parsed package.json.
 * @returns {string} Its version.
 */
const versionOf = (value) => {
  if (!(value instanceof Object)) {
    throw new TypeError("A workspace package.json must be an object.");
  }

  /** @type {[string, unknown][]} */
  const fields = Object.entries(value);
  const version = fields.find(([name]) => name === "version")?.[1];

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- this is the I/O boundary: it parses a package.json read from disk.
  if (typeof version !== "string") {
    throw new TypeError("A published workspace package needs a version.");
  }

  return version;
};

/**
 * @param {unknown} value - A parsed package.json.
 * @param {string} name - A peer dependency.
 * @returns {string} The range the package asks for.
 */
const peerRangeOf = (value, name) => {
  /** @type {[string, unknown][]} */
  const fields = value instanceof Object ? Object.entries(value) : [];
  const peers = fields.find(([field]) => field === "peerDependencies")?.[1];

  /** @type {[string, unknown][]} */
  const ranges = peers instanceof Object ? Object.entries(peers) : [];
  const range = ranges.find(([peer]) => peer === name)?.[1];

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- this is the I/O boundary: it parses a package.json read from disk.
  if (typeof range !== "string") {
    throw new TypeError(
      `The published package needs a peer range for ${name}.`
    );
  }

  return range;
};

/*
 * Workspace packages that are published to npm. packages/ui depends on them as `workspace:*`,
 * which means nothing outside the monorepo, so registry items name them with the range of the
 * version this registry was built against.
 */
const publishedWorkspacePackages = new Map(
  await Promise.all(
    [
      [fontsPackage, "../fonts/package.json"],
      ["@erbium-ui/icons", "../icons/package.json"],
      ["@erbium-ui/react", "../react/package.json"],
    ].map(async ([name, manifest]) => {
      /** @type {unknown} */
      const workspacePackage = JSON.parse(
        await readFile(path.join(packageRoot, manifest), "utf-8")
      );

      /** @type {[string, string]} */
      return [name, `${name}@^${versionOf(workspacePackage)}`];
    })
  )
);

/** @type {unknown} */
const reactPackageJson = JSON.parse(
  await readFile(path.join(packageRoot, "../react/package.json"), "utf-8")
);

/**
 * @param {unknown} value - A parsed object.
 * @param {string[]} keys - The path to a string inside it.
 * @returns {string | undefined} The string, when there is one.
 */
const stringAt = (value, ...keys) => {
  let current = value;

  for (const key of keys) {
    /** @type {[string, unknown][]} */
    const fields = current instanceof Object ? Object.entries(current) : [];
    current = fields.find(([name]) => name === key)?.[1];
  }

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- this is the I/O boundary: it parses a package.json read from disk.
  return typeof current === "string" ? current : undefined;
};

/** @type {unknown} */
const rootPackageJson = JSON.parse(
  await readFile(path.join(packageRoot, "../../package.json"), "utf-8")
);

const exactVersion = /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/u;
const openRange = /^[~^]\d/u;

/**
 * The range of the version the source is built against, from the workspace catalog. An update
 * raises a project that is behind it, so downstream apps keep up with the APIs the source calls.
 * @param {string} name - An npm package an item imports.
 * @returns {string} The name, with that range where the catalog states a version.
 */
const catalogSpec = (name) => {
  const version =
    stringAt(rootPackageJson, "workspaces", "catalog", name) ??
    stringAt(packageJson, "dependencies", name) ??
    stringAt(packageJson, "peerDependencies", name) ??
    "";

  if (exactVersion.test(version)) {
    return `${name}@^${version}`;
  }

  return openRange.test(version) ? `${name}@${version}` : name;
};

const tiptapReact = "@tiptap/react";
const editorPeers = ["@tiptap/core", "@tiptap/pm"];

const markdownPeers = [
  ...editorPeers,
  "@tiptap/extension-highlight",
  "@tiptap/extension-list",
  "@tiptap/markdown",
  "@tiptap/starter-kit",
  "marked",
];

/*
 * Optional peers of @erbium-ui/react, by the entry that needs them. An item that imports the entry
 * installs them too, at the range the package asks for.
 */
const optionalPeersByEntry = new Map([
  [
    "@erbium-ui/react/editor",
    [
      ...editorPeers,
      "@tiptap/extension-drag-handle",
      "@tiptap/extension-drag-handle-react",
      "@tiptap/extension-node-range",
      tiptapReact,
      "@tiptap/suggestion",
    ],
  ],
  [
    "@erbium-ui/react/editor/blocks",
    [
      ...editorPeers,
      "@tiptap/extension-details",
      "@tiptap/extension-table",
      "@tiptap/extension-text-style",
      tiptapReact,
    ],
  ],
  [
    "@erbium-ui/react/editor/presets/block",
    [
      ...markdownPeers,
      "@tiptap/extension-code-block",
      "@tiptap/extension-node-range",
      tiptapReact,
    ],
  ],
  [
    "@erbium-ui/react/composer",
    [...markdownPeers, tiptapReact, "@tiptap/suggestion"],
  ],
  ["@erbium-ui/react/editor/markdown", markdownPeers],
  ["@erbium-ui/react/editor/presets/composer", markdownPeers],
  [
    "@erbium-ui/react/video-player",
    ["@tanstack/react-hotkeys", "@videojs/react"],
  ],
  ["@erbium-ui/react/video-player/hls", ["@videojs/react"]],
]);

/**
 * @param {string} specifier - An import specifier of an item.
 * @returns {string[]} The optional peers it needs, each with its version range.
 */
const optionalPeerSpecs = (specifier) =>
  (optionalPeersByEntry.get(specifier) ?? []).map(
    (peer) => `${peer}@${peerRangeOf(reactPackageJson, peer)}`
  );

/**
 * @param {string} name - An npm package an item imports.
 * @returns {string} The name, with the version range an install of it needs.
 */
const dependencySpec = (name) => {
  // A package @erbium-ui/react takes as a peer keeps that range, so one item never asks for two.
  const peer = stringAt(reactPackageJson, "peerDependencies", name);

  return (
    publishedWorkspacePackages.get(name) ??
    (peer === undefined ? catalogSpec(name) : `${name}@${peer}`)
  );
};

const sourceExtensions = [".tsx", ".ts", ".jsx", ".js", ".css"];
const scriptExtensions = new Set([".ts", ".tsx"]);

const internalImportGap =
  /(?<line>from "@\/registry\/erbium\/[^"\n]+";)\n\n(?=import [^;"]+"@\/registry\/erbium\/)/gu;

const titleWord = /(?:^|-)\w/gu;
const importSpecifier = /(?:from\s*|import\s*)["'](?<specifier>[^"']+)["']/gu;
const scriptExtension = /\.(?:tsx|ts)$/u;
const componentsDirectory = /^components\//u;
const statefulPrefix = /^stateful\/stateful-/u;

/** @type {Record<string, SourceType>} */
const typeByDirectory = {
  blocks: "registry:block",
  charts: "registry:component",
  components: "registry:ui",
  editor: "registry:component",
  hooks: "registry:hook",
};

/** @type {Record<string, string>} */
const targetByDirectory = {
  classes: "@lib/classes",
  editor: "@editor",
};

/** @type {Record<string, string>} */
const targetByType = {
  "registry:block": "@blocks",
  "registry:component": "@components/charts",
  "registry:hook": "@hooks",
  "registry:ui": "@ui",
};

/**
 * Orders strings by code unit, as Array#sort does without a comparator.
 * @param {string} left - The first string.
 * @param {string} right - The second string.
 * @returns {number} A negative, zero, or positive sort order.
 */
const compareCodeUnits = (left, right) => {
  if (left === right) {
    return 0;
  }

  return left < right ? -1 : 1;
};

/**
 * @param {string} left - The first string.
 * @param {string} right - The second string.
 * @returns {number} The locale order of the two strings.
 */
const compareLocale = (left, right) => left.localeCompare(right);

/**
 * @param {string} specifier - A bare import specifier.
 * @returns {string} The npm package name, including its scope.
 */
const packageName = (specifier) => {
  const parts = specifier.split("/");

  return (
    specifier.startsWith("@") ? parts.slice(0, 2) : parts.slice(0, 1)
  ).join("/");
};

/**
 * @param {string} name - A kebab-case item name.
 * @returns {string} The name in title case.
 */
const title = (name) =>
  name
    .replaceAll(titleWord, (match) => ` ${match.at(-1)?.toUpperCase() ?? ""}`)
    .trim();

/**
 * @param {string} source - Module source text.
 * @returns {string[]} The import specifiers, in source order.
 */
const readImports = (source) =>
  [...source.matchAll(importSpecifier)].flatMap(
    (match) => match.groups?.specifier ?? []
  );

/**
 * @param {string} file - A file path.
 * @returns {Promise<boolean>} Whether the path exists and is a file.
 */
const isFile = async (file) => {
  try {
    const stats = await stat(file);

    return stats.isFile();
  } catch {
    return false;
  }
};

/**
 * Resolves a relative or `#` import to a source file the way the bundler does.
 * @param {string} specifier - The import specifier.
 * @param {string} sourceFile - The importing file.
 * @returns {Promise<string | undefined>} The first existing file by extension order.
 */
const getInternalItem = async (specifier, sourceFile) => {
  const aliased = specifier.startsWith("#");

  const basePath = aliased
    ? path.join(sourceRoot, specifier.slice(1))
    : path.resolve(path.dirname(sourceFile), specifier);

  const candidates =
    aliased || specifier.startsWith(".")
      ? sourceExtensions.map((extension) => `${basePath}${extension}`)
      : [];

  const found = await Promise.all(
    candidates.map(async (candidate) => await isFile(candidate))
  );

  return candidates.find((_candidate, index) => found[index]);
};

/**
 * @param {string} directory - A directory.
 * @returns {Promise<string[]>} The names of the files directly inside it.
 */
const filesIn = async (directory) => {
  const entries = await readdir(directory, { withFileTypes: true });

  return entries.flatMap((entry) => (entry.isDirectory() ? [] : [entry.name]));
};

/**
 * @param {string} directory - A directory.
 * @returns {Promise<string[]>} Every file path below it, in directory order.
 */
const filesInRecursive = async (directory) => {
  const entries = await readdir(directory, { withFileTypes: true });

  const nested = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);

      return entry.isDirectory()
        ? await filesInRecursive(entryPath)
        : [entryPath];
    })
  );

  return nested.flat();
};

/**
 * @param {string} file - A file path or name.
 * @returns {string} The path without its extension.
 */
const withoutExtension = (file) => file.slice(0, -path.extname(file).length);

/** @type {Map<string, string>} */
const itemBySource = new Map();
const componentRoot = path.join(sourceRoot, "components");
const blockRoot = path.join(sourceRoot, "blocks");
const chartRoot = path.join(sourceRoot, "charts");
const editorRoot = path.join(sourceRoot, "editor");

for (const filePath of await filesInRecursive(componentRoot)) {
  if (scriptExtensions.has(path.extname(filePath))) {
    const name = withoutExtension(path.relative(componentRoot, filePath))
      .replace(statefulPrefix, "stateful/")
      .split(path.sep)
      .join("-");

    itemBySource.set(filePath, name);
  }
}

// Blocks, charts, and editor parts name items by their path inside their own directory.
const namedRoots = [blockRoot, chartRoot, editorRoot];

const namedListings = await Promise.all(
  namedRoots.map(async (root) => await filesInRecursive(root))
);

for (const [index, root] of namedRoots.entries()) {
  for (const filePath of namedListings[index] ?? []) {
    if (scriptExtensions.has(path.extname(filePath))) {
      itemBySource.set(
        filePath,
        withoutExtension(path.relative(root, filePath))
          .split(path.sep)
          .join("-")
      );
    }
  }
}

const flatDirectories = ["classes", "hooks", "lib"];

const flatListings = await Promise.all(
  flatDirectories.map(
    async (directory) => await filesIn(path.join(sourceRoot, directory))
  )
);

for (const [index, directory] of flatDirectories.entries()) {
  for (const file of flatListings[index] ?? []) {
    if (scriptExtensions.has(path.extname(file))) {
      const name = withoutExtension(file);
      itemBySource.set(
        path.join(sourceRoot, directory, file),
        directory === "classes" ? `${name}-classes` : name
      );
    }
  }
}

// A consuming package exports `lib/*` (including classes) and `hooks/*` as `.ts` files and the other directories as
// `.tsx` files, the shadcn monorepo layout. A file with the other extension installs there but
// cannot be resolved, so the build rejects it here.
const typeScriptDirectories = new Set(flatDirectories);

for (const sourceFile of itemBySource.keys()) {
  const sourcePath = path
    .relative(sourceRoot, sourceFile)
    .split(path.sep)
    .join("/");

  const [directory = ""] = sourcePath.split("/");
  const expected = typeScriptDirectories.has(directory) ? ".ts" : ".tsx";

  if (path.extname(sourceFile) !== expected) {
    throw new Error(
      `src/${sourcePath} must be a ${expected} file to resolve once installed.`
    );
  }
}

/**
 * Describes one source file as a registry item.
 * @param {string} sourceFile - The source file path.
 * @param {string} name - The item name.
 * @param {SourceType} type - The registry item type.
 * @returns {Promise<RegistryItem>} The registry item.
 */
const itemFor = async (sourceFile, name, type) => {
  const source = await readFile(sourceFile, "utf-8");
  const specifiers = readImports(source);

  const internalFiles = await Promise.all(
    specifiers.map(
      async (specifier) => await getInternalItem(specifier, sourceFile)
    )
  );

  /** @type {Set<string>} */
  const registryDependencies = new Set();

  /** @type {Set<string>} */
  const npmDependencies = new Set();

  for (const [index, specifier] of specifiers.entries()) {
    const internalFile = internalFiles[index];

    const internalName =
      internalFile === undefined ? undefined : itemBySource.get(internalFile);

    if (internalName !== undefined) {
      registryDependencies.add(`@erbium/${internalName}`);
      continue;
    }

    if (specifier.startsWith("#")) {
      throw new Error(`Unresolved import ${specifier} in ${sourceFile}`);
    }

    if (
      !specifier.startsWith(".") &&
      dependencies.has(packageName(specifier))
    ) {
      npmDependencies.add(dependencySpec(packageName(specifier)));
    }

    for (const peer of optionalPeerSpecs(specifier)) {
      npmDependencies.add(peer);
    }
  }

  const sourcePath = path
    .relative(packageRoot, sourceFile)
    .split(path.sep)
    .join("/");

  const kind =
    type === "registry:ui" ? "component" : type.slice("registry:".length);

  /** @type {Omit<RegistryItem, "files">} */
  const head = {
    name,
    type,
    title: title(name),
    description: `Erbium ${name.replaceAll("-", " ")} ${kind}.`,
  };

  if (npmDependencies.size > 0) {
    head.dependencies = [...npmDependencies].toSorted(compareLocale);
  }

  if (registryDependencies.size > 0) {
    head.registryDependencies = [...registryDependencies].toSorted(
      compareLocale
    );
  }

  const targetFile =
    name === "utils"
      ? "erbium-utils.ts"
      : sourcePath.split("/").slice(2).join("/");

  const [, directory = ""] = sourcePath.split("/");

  const targetDirectory =
    targetByDirectory[directory] ?? targetByType[type] ?? "@lib";

  return {
    ...head,
    files: [
      { path: sourcePath, target: `${targetDirectory}/${targetFile}`, type },
    ],
  };
};

const sourceItems = await Promise.all(
  [...itemBySource].map(async ([sourceFile, name]) => {
    const [directory = ""] = path
      .relative(sourceRoot, path.dirname(sourceFile))
      .split(path.sep);

    return await itemFor(
      sourceFile,
      name,
      typeByDirectory[directory] ?? "registry:lib"
    );
  })
);

// Global styles rely on Tailwind v4 and the listed plugins. Preserve the source
// layout so the relative CSS imports continue to work in the consuming project.
const styleDirectoryFiles = await filesIn(path.join(sourceRoot, "styles"));

const styleFiles = styleDirectoryFiles
  .filter((file) => file.endsWith(".css"))
  .toSorted(compareCodeUnits);

// Preserve font licenses in source installations. The font faces and binaries are owned by
// @erbium-ui/fonts and self-hosted through the consumer's bundler.
const fontLicenses = ["OFL.txt", "Vazirmatn-OFL.txt", "PaperMono-OFL.txt"];

const plainFile = "registry:file";

// `Icon` brings the folders that apps copy their own SVG files into. The Vite plugin of
// @erbium-ui/icons reads them, and what an icon is for follows from its folder.
const iconFolders = ["brands", "ui"];

for (const item of sourceItems) {
  if (item.name === "icon") {
    item.files.push(
      ...iconFolders.map((folder) => ({
        path: `src/icons/${folder}/README.md`,
        target: `~/src/icons/${folder}/README.md`,
        type: plainFile,
      }))
    );
  }
}

/** @type {RegistryItem} */
const stylesItem = {
  dependencies: [
    dependencySpec(fontsPackage),
    ...[
      "@bklit/ui",
      "easing-gradients",
      "shadcn",
      "shadow-plugin",
      "tailwindcss",
      "tw-animate-css",
    ].map(dependencySpec),
  ],
  description:
    "Erbium global styles, theme tokens, fonts, and Tailwind utilities.",
  files: [
    ...styleFiles.map((file) => ({
      path: `src/styles/${file}`,
      target: `~/src/styles/${file}`,
      type: plainFile,
    })),
    ...fontLicenses.map((file) => ({
      path: `src/assets/fonts/${file}`,
      target: `~/src/assets/fonts/${file}`,
      type: plainFile,
    })),
  ],
  name: "styles",
  title: "Erbium styles",
  type: "registry:item",
};

const items = [...sourceItems, stylesItem].toSorted((a, b) =>
  compareLocale(a.name, b.name)
);

await writeJson(path.join(packageRoot, "registry.json"), {
  items,
  $schema: "https://ui.shadcn.com/schema/registry.json",
  homepage: "https://github.com/erbium-app/erbium-ui",
  name: "erbium",
});

/**
 * Rewrites one registry file for the public registry: internal imports use canonical shadcn
 * aliases. Font licenses are read from @erbium-ui/fonts while keeping their source targets.
 * @param {RegistryFile} file - A registry file.
 * @returns {Promise<RegistryFile & { content: string }>} The file with its public content.
 */
const publicFile = async (file) => {
  const sourceFile = file.path.startsWith("src/assets/fonts/")
    ? path.join(fontPackageRoot, path.basename(file.path))
    : path.join(packageRoot, file.path);

  let content = await readFile(sourceFile, "utf-8");

  const specifiers = readImports(content);

  const internals = await Promise.all(
    specifiers.map(
      async (specifier) => await getInternalItem(specifier, sourceFile)
    )
  );

  for (const [index, specifier] of specifiers.entries()) {
    const internal = internals[index];

    if (internal === undefined || !itemBySource.has(internal)) {
      continue;
    }

    const local = path
      .relative(sourceRoot, internal)
      .split(path.sep)
      .join("/")
      .replace(scriptExtension, "");

    // An explicit .js specifier disambiguates the class module from its .tsx/.jsx
    // counterpart. TypeScript resolves it to the .ts source and JS installs emit .js.
    const basename = path.posix.basename(local);
    const classSource = path.join(sourceRoot, "classes", `${basename}.ts`);
    // Shadcn uses the components alias to locate separately targeted files.
    const separateDirectory = /^(?:blocks|editor)\//u.test(local);
    let target = local;

    if (local.startsWith("classes/")) {
      target = `lib/${local}.js`;
    } else if (
      !separateDirectory &&
      internal.endsWith(".tsx") &&
      itemBySource.has(classSource)
    ) {
      target = `${local}.jsx`;
    }

    const canonical = separateDirectory
      ? `@/registry/erbium/components/${target}`
      : `@/registry/erbium/${target === "lib/utils" ? "lib/erbium-utils" : target.replace(componentsDirectory, "ui/")}`;

    content = content
      .replaceAll(`"${specifier}"`, `"${canonical}"`)
      .replaceAll(`'${specifier}'`, `'${canonical}'`);
  }

  // The formatter parts aliases from siblings; here both are the same kind of import.
  return {
    ...file,
    content: content.replaceAll(internalImportGap, "$<line>\n"),
  };
};

// Public source uses canonical shadcn aliases so custom consumer aliases work.
await mkdir(path.join(packageRoot, "public/r"), { recursive: true });

// Every item writes its own file, so items build in parallel; Promise.all keeps
// the sorted order for the public index.
const publicItems = await Promise.all(
  items.map(async (item) => {
    const files = await Promise.all(
      item.files.map(async (file) => await publicFile(file))
    );

    const entry = { ...item, files };

    await writeJson(path.join(packageRoot, "public/r", `${item.name}.json`), {
      $schema: "https://ui.shadcn.com/schema/registry-item.json",
      ...entry,
    });

    return entry;
  })
);

// Consumers install @erbium-ui/fonts and let their own bundler serve the files.
const publicStyles = publicItems.find((item) => item.name === "styles");

const hasFontsDependency =
  publicStyles?.dependencies?.some(
    (dependency) =>
      dependency === fontsPackage || dependency.startsWith(`${fontsPackage}@`)
  ) === true;

if (!hasFontsDependency) {
  throw new Error(
    `The public styles registry item must depend on ${fontsPackage}.`
  );
}

const externalFontUrl =
  /https?:\/\/(?:ui\.erbium\.app\/fonts|[^"')\s]+\.(?:woff2?|ttf|otf))/u;

const hostedFonts = publicItems.flatMap((item) =>
  item.files.flatMap((file) =>
    externalFontUrl.test(file.content) ? [`${item.name}:${file.path}`] : []
  )
);

if (hostedFonts.length > 0) {
  throw new Error(
    `Public registry files must self-host font assets: ${hostedFonts.join(", ")}`
  );
}

await writeJson(path.join(packageRoot, "public/r/registry.json"), {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  homepage: "https://github.com/erbium-app/erbium-ui",
  items: publicItems,
  name: "erbium",
});

// A deleted source leaves its public file behind, which the registry would keep serving. Remove
// every file that no current item writes, as the showcase registry does.
const publicDirectory = path.join(packageRoot, "public/r");

const expectedFiles = new Set([
  "registry.json",
  ...items.map((item) => `${item.name}.json`),
]);

const publicFiles = await readdir(publicDirectory);

const orphans = publicFiles.filter(
  (file) => file.endsWith(".json") && !expectedFiles.has(file)
);

await Promise.all(
  orphans.map(async (file) => {
    await unlink(path.join(publicDirectory, file));
  })
);

if (orphans.length > 0) {
  process.stdout.write(
    `Removed orphaned registry items: ${orphans.join(", ")}\n`
  );
}
