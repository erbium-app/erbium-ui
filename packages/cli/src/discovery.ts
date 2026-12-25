import { rm } from "node:fs/promises";

import * as Schema from "effect/Schema";

import {
  atomicWrite,
  loadLock,
  lockPath,
  validateAliases,
  readText,
  safePath,
} from "#project";
import { normalizeItem, openRegistry } from "#registry";
import {
  defaultRegistry,
  nativeRegistry,
  saveRegistryConfig,
} from "#registry-config";
import { parseJson } from "#revision";

export const docsSite = "https://ui.erbium.app";

const configRecord = Schema.decodeUnknownSync(
  Schema.Record(Schema.String, Schema.Json)
);

const pageIndex = Schema.decodeUnknownSync(
  Schema.Struct({
    pages: Schema.Array(
      Schema.Struct({
        route: Schema.String,
        title: Schema.String,
        markdownUrl: Schema.String,
      })
    ),
  })
);

const skillPath = ".agents/skills/erbium-ui/SKILL.md";

const agentBlock =
  "<!-- erbium-ui:begin -->\nUse the local Erbium UI skill in `.agents/skills/erbium-ui/SKILL.md` for component discovery and managed installs.\n<!-- erbium-ui:end -->";

const fetchText = async (url: URL) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });

  if (!response.ok) {
    throw new Error(
      `Documentation returned HTTP ${response.status} for ${url.pathname}.`
    );
  }

  return await response.text();
};

const webRegistries = {
  "@erbium": `${docsSite}/r/ui/{name}.json`,
  "@erbium-examples": `${docsSite}/r/examples/{name}.json`,
};

const nativeRegistries = { "@erbium": `${nativeRegistry}/{name}.json` };

/** `shadcn init` does not support React Native, so `init --native` writes its config. */
const nativeComponents = {
  $schema: "https://ui.shadcn.com/schema.json",
  style: "new-york",
  rsc: false,
  tsx: true,
  tailwind: {
    config: "",
    css: "src/styles/globals.css",
    baseColor: "neutral",
    cssVariables: true,
  },
  aliases: {
    components: "@/components",
    ui: "@/components/ui",
    hooks: "@/hooks",
    lib: "@/lib",
    utils: "@/lib/utils",
  },
};

const docsPath = (native: boolean) => (native ? "/docs/native" : "/docs");

interface Setup {
  agents: boolean;
  headers: readonly string[];
  native: boolean;
  registry: string;
}

/** Checks the import aliases, in the config a new React Native project is given if need be. */
const checkAliases = async (root: string, file: string, native: boolean) => {
  if (!native || (await readText(file)) !== undefined) {
    await validateAliases(root);

    return;
  }

  await atomicWrite(file, `${JSON.stringify(nativeComponents, null, 2)}\n`);

  try {
    await validateAliases(root);
  } catch (error) {
    await rm(file);

    throw new Error(
      'Add an "@/*" path to compilerOptions.paths in tsconfig.json, such as "@/*": ["./src/*"], then run this again.',
      { cause: error }
    );
  }
};

export const initialize = async (
  root: string,
  { agents, headers, native, registry }: Setup
) => {
  const componentsPath = await safePath(root, "components.json");
  await checkAliases(root, componentsPath, native);

  const config = configRecord(
    parseJson((await readText(componentsPath)) ?? "{}")
  );

  // A project set up for the web first keeps its config and changes platform.
  const configured = Object.fromEntries(
    Object.entries(configRecord(config.registries ?? {})).filter(
      ([namespace, url]) =>
        !(native && namespace === "@erbium" && url === webRegistries[namespace])
    )
  );

  const lock = await safePath(root, lockPath);
  await loadLock(root);

  const defaults = native ? nativeRegistries : webRegistries;

  if (headers.length > 0 && !registry) {
    throw new Error("--header requires --registry.");
  }

  const saved = registry || (native ? nativeRegistry : "");

  const changed = saved ? await saveRegistryConfig(root, saved, headers) : [];

  if (
    Object.keys(defaults).some(
      (namespace) => !Object.hasOwn(configured, namespace)
    )
  ) {
    await atomicWrite(
      componentsPath,
      `${JSON.stringify({ ...config, registries: { ...defaults, ...configured } }, null, 2)}\n`
    );
    changed.push("components.json");
  }

  if ((await readText(lock)) === undefined) {
    await atomicWrite(lock, '{ "version": 1, "items": {} }\n');
    changed.push(lockPath);
  }

  if (agents) {
    const skill = await safePath(root, skillPath);
    const instructions = await safePath(root, "AGENTS.md");
    const existing = (await readText(instructions)) ?? "";

    if ((await readText(skill)) === undefined) {
      await atomicWrite(
        skill,
        `---\nname: erbium-ui\ndescription: Find, install, and update Erbium UI${native ? " React Native" : ""} source.\n---\n\nUse \`erbium search\` and \`erbium docs\` before creating UI. Install with \`erbium add\`, or use shadcn and then \`erbium adopt\`. Commit the tracked source and its provenance. To update, read \`erbium changes\` and the upgrade notes at ${docsSite}${docsPath(native)}/changelog.md, then run \`erbium update\`. Run \`erbium check\` after editing.\n\nRead ${docsSite}${docsPath(native)}/installation.md for setup.\n`
      );
      changed.push(skillPath);
    }

    if (!existing.includes("<!-- erbium-ui:begin -->")) {
      const prefix = existing.length === 0 ? "" : `${existing.trimEnd()}\n\n`;
      await atomicWrite(instructions, `${prefix}${agentBlock}\n`);
      changed.push("AGENTS.md");
    }
  }

  return changed;
};

export const search = async (
  root: string,
  location: string,
  terms: readonly string[]
) => {
  const registry = await openRegistry(root, location);
  const words = terms.map((term) => term.toLowerCase());

  const matches = Object.entries(registry.items).flatMap(([id, revision]) => {
    const metadata = registry.catalog[id];
    const name = id.split("/")[1] ?? id;
    const title = metadata?.title?.toLowerCase() ?? "";

    const content = [
      id,
      title,
      metadata?.description,
      ...(metadata?.keywords ?? []),
    ]
      .join(" ")
      .toLowerCase();

    if (!words.every((word) => content.includes(word))) {
      return [];
    }

    let score = 0;

    for (const word of words) {
      if (word === id || word === name || word === title) {
        score += 4;
      } else {
        // oxlint-disable-next-line react-doctor/js-set-map-lookups -- substring searches in two strings, not array lookups.
        score += name.includes(word) || title.includes(word) ? 2 : 1;
      }
    }

    return [{ score, item: { id, revision, ...metadata } }];
  });

  return matches
    .toSorted((left, right) => right.score - left.score)
    .map(({ item }) => item);
};

export const registryDocumentation = async (
  cwd: string,
  location: string,
  topic: string
) => {
  const registry = await openRegistry(cwd, location);
  const id = normalizeItem(topic);
  const digest = registry.items[id];

  if (digest === undefined) {
    throw new Error(
      `No registry item found for ${id}. Use erbium search to discover items.`
    );
  }

  const { item } = await registry.load(id, digest);
  const info = registry.catalog[id];

  const dependencies = [
    ...(item.registryDependencies ?? []),
    ...(item.dependencies ?? []),
    ...(item.devDependencies ?? []),
  ];

  const files = (item.files ?? []).map(({ target, content }) => {
    let width = 3;

    for (const [run] of content.matchAll(/`+/gu)) {
      width = Math.max(width, run.length + 1);
    }

    const fence = "`".repeat(width);

    return `## ${target}\n\n${fence}\n${content}\n${fence}`;
  });

  return [
    `# ${info?.title ?? id}`,
    info?.description,
    `Revision: ${digest}`,
    dependencies.length === 0
      ? undefined
      : `Dependencies: ${dependencies.join(", ")}`,
    ...files,
  ]
    .filter(Boolean)
    .join("\n\n");
};

const isNativePage = (route: string) =>
  `${route}/`.startsWith(`${docsPath(true)}/`);

export const documentation = async (
  topic: string,
  site: string,
  native = false
) => {
  const origin = new URL(site);

  const index = pageIndex(
    parseJson(await fetchText(new URL("/api/docs.json", origin)))
  );

  const name = topic.split("/").at(-1);

  // Both platforms have a page for most components, and a project wants its own.
  const match =
    index.pages.find((page) => page.route === topic) ??
    index.pages.find(
      ({ route }) =>
        isNativePage(route) === native && route.split("/").at(-1) === name
    );

  if (match === undefined) {
    throw new Error(
      `No documentation found for ${topic}. Use erbium search to discover items.`
    );
  }

  const url = new URL(new URL(match.markdownUrl, origin).pathname, origin);

  return await fetchText(url);
};

export const history = async (root: string, location: string, item: string) => {
  const registry = await openRegistry(root, location);
  const id = normalizeItem(item);
  const current = registry.items[id];
  const releases = await registry.history();
  let previous: string | undefined;

  const entries = releases
    .toReversed()
    .flatMap(({ commit, date, items }) => {
      const revision = items[id];
      const changed = revision !== previous;
      previous = revision;

      return revision !== undefined && changed
        ? [{ id, revision, commit, date, current: revision === current }]
        : [];
    })
    .toReversed();

  if (current !== undefined && entries[0]?.revision !== current) {
    return [
      { id, revision: current, commit: null, date: null, current: true },
      ...entries,
    ];
  }

  return entries;
};

/** Registry releases that changed tracked items since they were installed, newest first. */
export const changes = async (
  cwd: string,
  location: string,
  names: readonly string[]
) => {
  const [registry, lock] = await Promise.all([
    openRegistry(cwd, location),
    loadLock(cwd),
  ]);

  const selected =
    names.length === 0 ? Object.keys(lock.items) : names.map(normalizeItem);

  const unknown = selected.filter((id) => !Object.hasOwn(lock.items, id));

  if (unknown.length > 0) {
    throw new Error(`${unknown.join(", ")} is not tracked.`);
  }

  // Items to look for, until the walk back reaches the revision the project has.
  const behind = new Map(
    selected.flatMap((id) => {
      const installed = lock.items[id]?.revision;

      return installed === undefined ||
        registry.items[id] === undefined ||
        registry.items[id] === installed
        ? []
        : [[id, installed] as const];
    })
  );

  if (behind.size === 0) {
    return [];
  }

  const releases = await registry.history();

  return releases.flatMap(({ commit, date, title, items }, index) => {
    const previous = releases[index + 1]?.items ?? {};

    const changed = [...behind].flatMap(([id, installed]) => {
      if (items[id] === installed) {
        behind.delete(id);

        return [];
      }

      return items[id] === previous[id] ? [] : [id];
    });

    return changed.length === 0
      ? []
      : [{ commit, date, title, items: changed }];
  });
};

export const defaultDocs = new URL(defaultRegistry).origin;
