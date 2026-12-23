import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/** The published packages, by folder. The first one's version is also the registry's. */
export const publishedPackages = ["react", "cli", "fonts", "icons"] as const;

export type PublishedPackage = (typeof publishedPackages)[number];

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

const isShipped = (file: string, folder: PublishedPackage | "ui") =>
  folder === "fonts"
    ? file.startsWith("packages/fonts/") &&
      !file.startsWith("packages/fonts/test/")
    : file.startsWith(`packages/${folder}/src/`) && !file.includes(".test.");

/** The published packages whose shipped source a commit changes. */
export const packagesChanged = (files: readonly string[]) =>
  publishedPackages.filter((name) =>
    files.some((file) => isShipped(file, name))
  );

/** Whether a commit changes anything people install, from npm or from the registry. */
export const changesShippedSource = (files: readonly string[]) =>
  packagesChanged(files).length > 0 ||
  files.some((file) => isShipped(file, "ui"));
