import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const reactNative = "react-native";
const shared = "core";

/** The published packages, by folder. */
export const publishedPackages = [
  "react",
  "cli",
  "fonts",
  "icons",
  reactNative,
] as const;

export type PublishedPackage = (typeof publishedPackages)[number];

/** What one changelog covers. */
export interface Platform {
  /** The package whose version is also the registry's. */
  main: PublishedPackage;
  packages: readonly PublishedPackage[];
  /** The folder of the components in its registry. */
  registry: "ui" | "ui-native";
}

export const platforms = {
  native: {
    main: reactNative,
    packages: [reactNative],
    registry: "ui-native",
  },
  web: {
    main: "react",
    packages: ["react", "cli", "fonts", "icons"],
    registry: "ui",
  },
} as const satisfies Record<string, Platform>;

export interface Commit {
  hash: string;
  /** When it was committed, in ISO format. */
  date: string;
  subject: string;
  /** Paths from the repository root. */
  files: string[];
}

/** A commit that set a package's version. */
export interface VersionBump {
  hash: string;
  version: string;
}

const root = fileURLToPath(new URL("../../", import.meta.url));

const git = (...args: string[]) =>
  // oxlint-disable-next-line sonarjs/no-os-command-from-path -- git has no fixed install path.
  execFileSync("git", args, {
    cwd: root,
    encoding: "utf-8",
    maxBuffer: 64 * 1024 * 1024,
  });

const log = (format: string, ...args: string[]) =>
  git(
    "log",
    "--first-parent",
    "--diff-merges=first-parent",
    "--reverse",
    // A separator no subject or path contains starts each record.
    `--format=%x1e${format}`,
    ...args
  )
    .split("\u001E")
    .slice(1);

/** Commits to what ships, oldest first. */
export const readCommits = (): Commit[] =>
  log(
    "%H%x1f%cI%x1f%s",
    "--name-only",
    "--",
    "packages/ui/src",
    "packages/ui-native/src",
    `packages/${shared}`,
    ...publishedPackages.map((name) => `packages/${name}`)
  ).map((record) => {
    const [header = "", ...files] = record.split("\n");
    const [hash = "", date = "", subject = ""] = header.split("\u001F");

    return { files: files.filter(Boolean), date, hash, subject };
  });

/** Every version a package has had, oldest first. */
export const readVersionBumps = (name: PublishedPackage): VersionBump[] =>
  log(
    "%H",
    "--patch",
    "--unified=0",
    '-G^  "version": ',
    "--",
    `packages/${name}/package.json`
  ).flatMap((record) => {
    const version = /^\+ {2}"version": "(?<version>[^"]+)"/mu.exec(record)
      ?.groups?.version;

    // A package at 0.0.0 has not been published.
    return version === undefined || version === "0.0.0"
      ? []
      : [{ hash: record.slice(0, record.indexOf("\n")), version }];
  });

const conventional =
  /^(?<type>[a-z]+)(?:\([^)]*\))?(?<breaking>!)?: (?<summary>.+)$/u;

export type ChangeKind = "breaking" | "feat" | "fix" | "perf";

/** What a commit means to people who use the library, or `undefined` when it changes nothing for them. */
export const describeCommit = (
  subject: string
): { kind: ChangeKind; summary: string } | undefined => {
  const { breaking, summary, type } = conventional.exec(subject)?.groups ?? {};

  // Lint fixes touch shipped files without changing what they do.
  if (summary === undefined || /\blint\b/u.test(summary)) {
    return undefined;
  }

  if (breaking !== undefined) {
    return { kind: "breaking", summary };
  }

  return type === "feat" || type === "fix" || type === "perf"
    ? { kind: type, summary }
    : undefined;
};

/** Whether a commit says it is about React Native only, as in `feat(native): …`. */
export const isNativeCommit = (subject: string) =>
  /^[a-z]+\((?:react-)?native\)!?:/u.test(subject);

const isShipped = (
  file: string,
  folder: Platform["registry"] | PublishedPackage | typeof shared
) =>
  folder === "fonts"
    ? file.startsWith("packages/fonts/") &&
      !file.startsWith("packages/fonts/test/")
    : file.startsWith(`packages/${folder}/src/`) && !file.includes(".test.");

/** The packages whose build bundles the shared logic, so a change to it needs a version of both. */
const bundlesShared = new Set<PublishedPackage>(["react", reactNative]);

/** The published packages whose shipped source a commit changes. */
export const packagesChanged = (
  files: readonly string[],
  packages: readonly PublishedPackage[] = publishedPackages
) =>
  packages.filter((name) =>
    files.some(
      (file) =>
        isShipped(file, name) ||
        (bundlesShared.has(name) && isShipped(file, shared))
    )
  );

/** Whether a commit changes anything people install, from npm or from the registry. */
export const changesShippedSource = (
  files: readonly string[],
  { packages, registry }: Platform = platforms.web
) =>
  packagesChanged(files, packages).length > 0 ||
  files.some((file) => isShipped(file, registry));
