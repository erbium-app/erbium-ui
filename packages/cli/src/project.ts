import { randomUUID } from "node:crypto";
import {
  lstat,
  mkdir,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";

import * as Schema from "effect/Schema";
import { getTsconfig, resolvePathAlias } from "get-tsconfig";

import { parseJson } from "#revision";
import type { Snapshot } from "#revision";

const digest = Schema.String.check(Schema.isPattern(/^[a-f0-9]{64}$/u));

const trackedItem = Schema.Struct({
  revision: digest,
  files: Schema.Record(Schema.String, digest),
  dependencies: Schema.Array(Schema.String),
  devDependencies: Schema.Array(Schema.String),
  registryDependencies: Schema.Array(Schema.String),
});

const lockSchema = Schema.Struct({
  version: Schema.Literal(1),
  items: Schema.Record(Schema.String, trackedItem),
  aliases: Schema.optionalKey(Schema.Record(Schema.String, Schema.String)),
});

const configSchema = Schema.Struct({
  aliases: Schema.Record(Schema.String, Schema.String),
  tsx: Schema.optionalKey(Schema.Boolean),
});

const aliasTarget =
  /^@(?<alias>ui|components|hooks|lib|blocks|editor)\/(?<suffix>.+)$/u;

const canonicalImport =
  /(?<quote>["'])@\/registry\/erbium\/(?<group>ui|components\/(?:blocks|editor)|components|hooks|lib|blocks|charts|editor)\/(?<name>[^"'\n]+)\k<quote>/gu;

// Shadcn emits TypeScript starting at the first token, omitting initial trivia.
const leadingTrivia = /^(?:#![^\r\n]*)?(?:\s+|\/\/[^\r\n]*|\/\*[\s\S]*?\*\/)*/u;

const reservedTargets = new Set([
  ".erbium",
  "components.json",
  "package.json",
  "package-lock.json",
  "bun.lock",
  "bun.lockb",
  "pnpm-lock.yaml",
  "yarn.lock",
]);

export const lockPath = ".erbium/lock.json";

export type LockedItem = typeof trackedItem.Type;

export type Lock = typeof lockSchema.Type;

export type ProjectConfig =
  ReturnType<typeof projectConfig> extends Promise<infer A> ? A : never;

const errorCode = Schema.decodeUnknownOption(
  Schema.Struct({ code: Schema.Literal("ENOENT") })
);

export const readText = async (file: string): Promise<string | undefined> => {
  try {
    return await readFile(file, "utf-8");
  } catch (error) {
    if (errorCode(error)._tag !== "Some") {
      throw error;
    }

    return undefined;
  }
};

const unsafeSegment = (part: string) =>
  !part || part === ".." || part === "." || part.includes(":");

const closedDirectories = new Set([".git", "node_modules"]);

export const safePath = async (
  root: string,
  target: string
): Promise<string> => {
  const segments = target.split("/");

  if (
    path.isAbsolute(target) ||
    target.includes("\\") ||
    segments.some(unsafeSegment) ||
    closedDirectories.has(segments[0] ?? "")
  ) {
    throw new Error(`Unsafe project path: ${target}`);
  }

  const prefixes = segments.map((_part, index) =>
    path.join(root, ...segments.slice(0, index + 1))
  );

  const entries = await Promise.all(
    prefixes.map(async (entry) => {
      try {
        return await lstat(entry);
      } catch (error) {
        if (errorCode(error)._tag !== "Some") {
          throw error;
        }

        return null;
      }
    })
  );

  if (entries.some((entry) => entry?.isSymbolicLink() === true)) {
    throw new Error(`Refusing to write through a symbolic link: ${target}`);
  }

  return path.join(root, ...segments);
};

export const atomicWrite = async (
  file: string,
  text: string
): Promise<void> => {
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${randomUUID()}.tmp`;

  try {
    await writeFile(temporary, text, { flag: "wx" });
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
};

export const loadLock = async (root: string): Promise<Lock> => {
  const text = await readText(await safePath(root, lockPath));

  return text === undefined
    ? { version: 1, items: {} }
    : Schema.decodeUnknownSync(lockSchema)(parseJson(text));
};

const decodeManifest = Schema.decodeUnknownOption(
  Schema.Struct({
    dependencies: Schema.Record(Schema.String, Schema.String),
  })
);

const usesReactNative = async (root: string) => {
  const text = await readText(path.join(root, "package.json"));
  const manifest = decodeManifest(parseJson(text ?? "{}"));

  return (
    manifest._tag === "Some" &&
    Object.hasOwn(manifest.value.dependencies, "react-native")
  );
};

export const projectConfig = async (root: string) => {
  const text = await readText(path.join(root, "components.json"));

  if (text === undefined) {
    throw new Error(
      (await usesReactNative(root))
        ? "Set up components.json with erbium init --native first."
        : "Set up components.json with shadcn init first."
    );
  }

  const config = Schema.decodeUnknownSync(configSchema)(parseJson(text));
  const { components } = config.aliases;

  if (
    components === undefined ||
    components.length === 0 ||
    config.tsx === false
  ) {
    throw new Error(
      "Erbium requires a TypeScript shadcn project with a components alias."
    );
  }

  const prefix = components.slice(0, components.lastIndexOf("/"));

  const aliases = {
    components,
    ui: config.aliases.ui ?? `${components}/ui`,
    hooks: config.aliases.hooks ?? `${prefix}/hooks`,
    lib: config.aliases.lib ?? `${prefix}/lib`,
    blocks: config.aliases.blocks ?? `${prefix}/blocks`,
    charts: `${components}/charts`,
    editor: config.aliases.editor ?? `${prefix}/editor`,
  };

  return { aliases, tsconfig: getTsconfig(root) };
};

const aliasName = Schema.decodeUnknownSync(
  Schema.Literals([
    "ui",
    "components",
    "hooks",
    "lib",
    "blocks",
    "charts",
    "editor",
  ])
);

const importAlias = (config: ProjectConfig, group: string): string =>
  config.aliases[aliasName(group)];

/*
 * Registry source ends some imports in `.js` or `.jsx` so shadcn can tell a class module from the
 * component that shares its name. A managed install places every file at an explicit target, and
 * package `exports` patterns such as `./lib/*` cannot resolve the extension, so it is removed.
 * `preserveExtensions` writes what shadcn writes, for adopting its installs.
 */
export const planFiles = (
  root: string,
  config: ProjectConfig,
  snapshot: Snapshot,
  preserveExtensions = false
) =>
  (snapshot.item.files ?? []).map((file) => {
    let target = file.target.slice(2);

    if (!file.target.startsWith("~/")) {
      const match = aliasTarget.exec(file.target);
      const alias = match?.groups?.alias;
      const suffix = match?.groups?.suffix;

      const [absolute] =
        alias !== undefined &&
        suffix !== undefined &&
        config.tsconfig !== undefined
          ? resolvePathAlias(
              config.tsconfig,
              `${importAlias(config, alias)}/${suffix}`
            )
          : [];

      if (absolute === undefined) {
        throw new Error(
          `Cannot resolve ${file.target} for ${snapshot.id}. Check components.json and tsconfig.json.`
        );
      }

      target = path.relative(root, absolute).split(path.sep).join("/");
    }

    if (
      target.startsWith(".erbium/") ||
      reservedTargets.has(target) ||
      /(?:^|\/)\.env(?:\.|$)/u.test(target)
    ) {
      throw new Error(`Protected install target: ${target}`);
    }

    const content =
      /\.tsx?$/u.test(target) &&
      file.type !== "registry:file" &&
      file.type !== "registry:item"
        ? file.content
            .replace(leadingTrivia, "")
            .replaceAll(
              canonicalImport,
              (_match, quote: string, group: string, name: string) => {
                const module = preserveExtensions
                  ? name
                  : name.replace(/\.jsx?$/u, "");

                // Older revisions use the bare block and editor groups for nested paths.
                const directory = group.replace("components/", "");

                const alias =
                  group === "blocks" || group === "editor"
                    ? `${config.aliases.components}/${group}`
                    : importAlias(config, directory);

                return `${quote}${alias}/${module}${quote}`;
              }
            )
        : file.content;

    return { content, target };
  });

export const validateAliases = async (root: string) => {
  const config = await projectConfig(root);
  const aliases: Record<string, string> = {};

  for (const [name, specifier] of Object.entries(config.aliases)) {
    const [resolved] =
      config.tsconfig === undefined
        ? []
        : resolvePathAlias(config.tsconfig, `${specifier}/erbium-target`);

    if (resolved === undefined) {
      throw new Error(
        `Alias ${specifier} does not resolve. Check components.json and tsconfig.json.`
      );
    }

    aliases[name] =
      path.relative(root, path.dirname(resolved)).split(path.sep).join("/") ||
      ".";
  }

  return aliases;
};
