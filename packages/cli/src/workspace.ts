import { glob, realpath, stat } from "node:fs/promises";
import path from "node:path";

import * as Schema from "effect/Schema";

import { lockPath, readText } from "#project";
import { configFile, readConfig } from "#registry-config";
import { parseJson } from "#revision";

export const manifestFile = "package.json";

const componentsFile = "components.json";

const workspaceManifest = Schema.decodeUnknownSync(
  Schema.Struct({
    workspaces: Schema.optionalKey(
      Schema.Union([
        Schema.Array(Schema.String),
        Schema.Struct({
          packages: Schema.optionalKey(Schema.Array(Schema.String)),
        }),
      ])
    ),
  })
);

const isList = Schema.is(Schema.Array(Schema.String));

export const exists = async (file: string): Promise<boolean> =>
  (await stat(file).catch(() => null)) !== null;

/** The entries of `packages:` in pnpm-workspace.yaml, which only ever holds a list of globs. */
const pnpmPatterns = (yaml: string) => {
  const lines = yaml.split(/\r?\n/u);
  const start = lines.findIndex((line) => /^packages:\s*$/u.test(line));
  const rest = start === -1 ? [] : lines.slice(start + 1);
  const end = rest.findIndex((line) => /^[^\s#-]/u.test(line));

  return (end === -1 ? rest : rest.slice(0, end)).flatMap(
    (line) =>
      /^\s*-\s*(?<quote>["']?)(?<glob>[^"'#\s]+)\k<quote>/u.exec(line)?.groups
        ?.glob ?? []
  );
};

/** The workspace globs a directory declares, or `undefined` when it is not a workspace root. */
const workspacePatterns = async (
  directory: string
): Promise<readonly string[] | undefined> => {
  const [yaml, text] = await Promise.all([
    readText(path.join(directory, "pnpm-workspace.yaml")),
    readText(path.join(directory, manifestFile)),
  ]);

  if (yaml !== undefined) {
    return pnpmPatterns(yaml);
  }

  const workspaces =
    text === undefined
      ? undefined
      : workspaceManifest(parseJson(text)).workspaces;

  return isList(workspaces) ? workspaces : workspaces?.packages;
};

/** A directory and the ones above it, nearest first. */
const ancestors = (directory: string): string[] => {
  const parent = path.dirname(directory);

  return parent === directory ? [directory] : [directory, ...ancestors(parent)];
};

/**
 * The repository a directory belongs to: the workspace root above it, or else the Git root, or
 * else the nearest package. `patterns` is empty for a repository with a single package.
 */
const repositoryOf = async (directory: string) => {
  const above = ancestors(directory);

  const gitChecks = await Promise.all(
    above.map(async (entry) => await exists(path.join(entry, ".git")))
  );

  const git = gitChecks.indexOf(true);
  const inside = git === -1 ? above : above.slice(0, git + 1);

  const [declared, manifests] = await Promise.all([
    Promise.all(inside.map(workspacePatterns)),
    Promise.all(
      inside.map(async (entry) => await exists(path.join(entry, manifestFile)))
    ),
  ]);

  const workspace = declared.findIndex((patterns) => patterns !== undefined);

  const last =
    workspace === -1
      ? Math.max(git === -1 ? manifests.indexOf(true) : git, 0)
      : workspace;

  return {
    // The directories from the starting one up to the repository root.
    levels: inside.slice(0, last + 1),
    patterns: declared[workspace] ?? [],
    root: inside[last] ?? directory,
  };
};

const matching = async (root: string, patterns: readonly string[]) => {
  const files = await Promise.all(
    patterns.map(
      async (pattern) =>
        await Array.fromAsync(
          glob(path.posix.join(pattern, manifestFile), {
            cwd: root,
            exclude: (name) => path.basename(name) === "node_modules",
          })
        )
    )
  );

  return files.flat().map((file) => path.join(root, path.dirname(file)));
};

const packagesIn = async (root: string, patterns: readonly string[]) => {
  const [included, excluded] = await Promise.all([
    matching(
      root,
      patterns.filter((pattern) => !pattern.startsWith("!"))
    ),
    matching(
      root,
      patterns.flatMap((pattern) =>
        pattern.startsWith("!") ? [pattern.slice(1)] : []
      )
    ),
  ]);

  const ignored = new Set(excluded);

  return [...new Set(included)]
    .filter((directory) => !ignored.has(directory))
    .toSorted();
};

/** Every package in the repository of a project, its root package included. */
export const repositoryPackages = async (project: string) => {
  const { patterns, root } = await repositoryOf(project);

  return {
    directories: [...new Set([root, ...(await packagesIn(root, patterns))])],
    root,
  };
};

const having = async (directories: readonly string[], file: string) => {
  const found = await Promise.all(
    directories.map(async (entry) => await exists(path.join(entry, file)))
  );

  return directories.filter((_entry, index) => found[index]);
};

const only = (root: string, found: readonly string[]) => {
  if (found.length > 1) {
    const names = found.map((entry) => path.relative(root, entry) || ".");

    throw new Error(
      `Several packages use Erbium: ${names.join(", ")}. Pass one with --cwd, or set "project" in ${configFile} at the repository root.`
    );
  }

  return found[0];
};

/**
 * Finds the package whose components a command is about, from anywhere in the repository.
 *
 * The nearest package that tracks Erbium source wins, then the `project` the root config names,
 * then the only package in the workspace that tracks source or has a components.json. Setting a
 * project up starts from the nearest components.json instead, so a second one can be added.
 * Without a match the starting directory is returned, and the command says what it is missing.
 */
export const locateProject = async (
  cwd: string,
  settingUp = false
): Promise<string> => {
  const start = await realpath(cwd);
  const { levels, patterns, root } = await repositoryOf(start);

  const [nearest] = await having(levels, settingUp ? componentsFile : lockPath);

  if (nearest !== undefined) {
    return nearest;
  }

  const { project } = await readConfig(root);

  if (project !== undefined) {
    const directory = path.resolve(root, project);

    if (!(await exists(path.join(directory, componentsFile)))) {
      throw new Error(
        `${configFile} sets "project" to ${project}, which has no ${componentsFile}.`
      );
    }

    return await realpath(directory);
  }

  const packages = await packagesIn(root, patterns);
  const tracked = only(root, await having(packages, lockPath));

  if (tracked !== undefined) {
    return tracked;
  }

  const [configured] = await having(levels, componentsFile);

  return (
    configured ?? only(root, await having(packages, componentsFile)) ?? start
  );
};
