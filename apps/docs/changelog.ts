import { existsSync, readdirSync, readFileSync } from "node:fs";

import reactNativePackage from "@erbium-ui/react-native/package.json" with { type: "json" };
import reactPackage from "@erbium-ui/react/package.json" with { type: "json" };

import {
  changesShippedSource,
  describeCommit,
  isNativeCommit,
  packagesChanged,
  platforms,
  readCommits,
  readVersionBumps,
} from "./commits";
import type {
  ChangeKind,
  Commit,
  Platform,
  PublishedPackage,
  VersionBump,
} from "./commits";
import { releaseDay, wasRecentlyUpdated } from "./src/content/release-date";

/** Optional notes for a version, in `<version>.md`. Everything else comes from Git. */
export const changelogDirectory = new URL(
  "../../packages/content/changelog/",
  import.meta.url
);

const repository = "https://github.com/erbium-app/erbium-ui";

/** A documentation page and the source files it covers, as paths or folders from the root. */
export interface ChangelogPage {
  href: string;
  title: string;
  sources: string[];
}

interface ChangelogInput {
  /** Commits to what ships, oldest first. */
  commits: readonly Commit[];
  /** Each package's versions, oldest first. */
  bumps: Readonly<Partial<Record<PublishedPackage, readonly VersionBump[]>>>;
  /** Notes by version. */
  notes: ReadonlyMap<string, string>;
  pages: readonly ChangelogPage[];
  /** Whose changelog it is, the web's by default. */
  platform?: Platform;
}

interface Change {
  commit: Commit;
  kind: ChangeKind;
  summary: string;
  pages: ChangelogPage[];
}

interface Release {
  version: string;
  date: string;
  changes: readonly Change[];
}

const groups: readonly (readonly [kind: ChangeKind, title: string])[] = [
  ["breaking", "Breaking changes"],
  ["feat", "New"],
  ["perf", "Faster"],
  ["fix", "Fixed"],
];

const covers = (page: ChangelogPage, file: string) =>
  page.sources.some((source) =>
    source.endsWith("/") ? file.startsWith(source) : file === source
  );

/*
 * A registry change is live as soon as it deploys, so it belongs to the version current at its
 * commit. A change to a published package reaches people with that package's next version, so it
 * belongs there, and stays out of the changelog until then.
 */
const groupByRelease = ({
  bumps,
  commits,
  pages,
  platform = platforms.web,
}: ChangelogInput) => {
  const positions = new Map(commits.map(({ hash }, index) => [hash, index]));

  const bumpPositions = (name: PublishedPackage) =>
    (bumps[name] ?? []).flatMap(({ hash }) => positions.get(hash) ?? []);

  const versions = bumps[platform.main] ?? [];

  const releases = versions.flatMap(({ hash, version }) => {
    const position = positions.get(hash);
    const commit = position === undefined ? undefined : commits[position];
    const changes: Change[] = [];

    return position === undefined || commit === undefined
      ? []
      : [{ date: commit.date.slice(0, 10), changes, position, version }];
  });

  /** Where a commit's changes became available, or `undefined` while a package still holds them. */
  const availableFrom = ({ files }: Commit, index: number) => {
    const shipped = packagesChanged(files, platform.packages).flatMap(
      (name) => {
        const published = bumpPositions(name);
        const [initial] = published;

        // Nobody was waiting for a package before its first version.
        return initial !== undefined && index < initial
          ? []
          : [published.find((position) => position >= index)];
      }
    );

    return shipped.includes(undefined)
      ? undefined
      : Math.max(index, ...shipped.map((position) => position ?? index));
  };

  // What came before the first version is not a change to anything people had.
  const first = releases[0]?.position ?? commits.length;

  for (const [index, commit] of commits.entries()) {
    const description = describeCommit(commit.subject);
    const position = availableFrom(commit, index);

    const isCovered =
      changesShippedSource(commit.files, platform) &&
      (platform.registry === "ui-native" || !isNativeCommit(commit.subject));

    if (
      index >= first &&
      description !== undefined &&
      position !== undefined &&
      isCovered
    ) {
      const release = releases.findLast((entry) => entry.position <= position);

      release?.changes.push({
        ...description,
        commit,
        pages: pages.filter((page) =>
          commit.files.some((file) => covers(page, file))
        ),
      });
    }
  }

  return releases.toReversed();
};

const inWords = (text: string) =>
  `-${text.toLowerCase().replaceAll(/[^a-z0-9]+/gu, "-")}-`;

/*
 * Whether a change is news on a page. Fixes are not, and neither is a change that only passes
 * through the page's source on the way to something else, so the commit has to name the page.
 */
const isNewsFor = ({ commit, kind }: Change, { href }: ChangelogPage) =>
  (kind === "feat" || kind === "breaking") &&
  inWords(commit.subject).includes(
    inWords(href.slice(href.lastIndexOf("/") + 1))
  );

/** A page and when something new last landed on it, as an ISO date. */
interface PageNews {
  date: string;
  href: string;
}

/** The most pages the sidebar marks at once. More than a few and the dots stop meaning anything. */
const maxRecentPages = 6;

/** The pages to mark as recently updated, each with the day of its latest news. */
export const recentPages = (news: readonly PageNews[], today: number) => {
  const recent = new Map<string, number[]>();

  for (const { date, href } of news.toSorted(
    (a, b) => Date.parse(b.date) - Date.parse(a.date)
  )) {
    const day = releaseDay(Date.parse(date));

    if (
      recent.size < maxRecentPages &&
      !recent.has(href) &&
      wasRecentlyUpdated(day, today)
    ) {
      recent.set(href, [day]);
    }
  }

  return Object.fromEntries(recent);
};

const maxLinks = 5;

const changeLine = ({ commit, pages, summary }: Change) => {
  const text = summary.replaceAll(/[\\*_[\]<>]/gu, String.raw`\$&`);
  const sentence = `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;

  const links = pages
    .slice(0, maxLinks)
    .map(({ href, title }) => `[${title}](${href})`);

  const rest = pages.length - links.length;

  if (rest > 0) {
    links.push(`${String(rest)} more`);
  }

  const source = `[${commit.hash.slice(0, 7)}](${repository}/commit/${commit.hash})`;

  return `- ${sentence} ${[...links, source].join(", ")}`;
};

const releaseMarkdown = (
  { changes, date, version }: Release,
  notes: string | undefined
) => {
  const sections = groups.flatMap(([kind, title]) => {
    // Newest first, like the releases.
    const lines = changes
      .flatMap((change) => (change.kind === kind ? [changeLine(change)] : []))
      .toReversed();

    return lines.length === 0 ? [] : [`**${title}**\n\n${lines.join("\n")}`];
  });

  return [
    `## v${version} · ${date}`,
    ...(notes === undefined ? [] : [notes]),
    ...sections,
  ].join("\n\n");
};

/** Where the notes for a platform's versions are, from the repository root. */
const notesFolder = (platform: Platform = platforms.web) =>
  platform.registry === "ui"
    ? "packages/content/changelog/"
    : "packages/content/changelog/native/";

/** The versions with a breaking change and no notes that say how to upgrade. */
const versionsWithoutNotes = (
  releases: readonly Release[],
  { notes, platform }: Pick<ChangelogInput, "notes" | "platform">
) =>
  releases.flatMap(({ changes, version }) => {
    const breaking = changes.find(({ kind }) => kind === "breaking");

    return breaking === undefined || notes.has(version)
      ? []
      : [
          `v${version} has a breaking change (${breaking.commit.subject}). Say how to upgrade in ${notesFolder(platform)}${version}.md.`,
        ];
  });

/** Builds the changelog from Git history, plus the notes written for a version. */
export const buildChangelog = (input: ChangelogInput) => {
  const releases = groupByRelease(input);
  const [problem] = versionsWithoutNotes(releases, input);

  if (problem !== undefined) {
    throw new Error(problem);
  }

  const { main } = input.platform ?? platforms.web;
  const versions = input.bumps[main] ?? [];
  const known = new Set(versions.map(({ version }) => version));
  const unknown = [...input.notes.keys()].filter((key) => !known.has(key));

  return {
    markdown: releases
      .map((release) =>
        releaseMarkdown(release, input.notes.get(release.version))
      )
      .join("\n\n"),
    /** What is new on each documentation page. */
    news: releases.flatMap(({ changes }) =>
      changes.flatMap((change): PageNews[] =>
        change.pages.flatMap((page) =>
          isNewsFor(change, page)
            ? [{ date: change.commit.date, href: page.href }]
            : []
        )
      )
    ),
    /** Notes for versions no commit has set. */
    unknown,
  };
};

/** The upgrade notes by version. Git keeps no empty folder, so before the first note there is none. */
export const readNotes = (directory: URL) =>
  new Map(
    (existsSync(directory) ? readdirSync(directory) : []).flatMap((file) =>
      file.endsWith(".md")
        ? [
            [
              file.slice(0, -".md".length),
              readFileSync(new URL(file, directory), "utf-8").trim(),
            ] as const,
          ]
        : []
    )
  );

const registryVersions = {
  "react-native": reactNativePackage.version,
  react: reactPackage.version,
};

const readInput = (platform: (typeof platforms)[keyof typeof platforms]) => ({
  bumps: Object.fromEntries(
    platform.packages.map((name) => [name, readVersionBumps(name)])
  ),
  commits: readCommits(),
  notes: readNotes(new URL(`../../${notesFolder(platform)}`, import.meta.url)),
  platform,
});

/** What the docs build would stop on: each version that breaks something and has no notes. */
export const readMissingNotes = () =>
  Object.values(platforms).flatMap((platform) => {
    const input = readInput(platform);

    return versionsWithoutNotes(groupByRelease({ ...input, pages: [] }), input);
  });

export const readChangelog = (
  pages: readonly ChangelogPage[],
  platform: (typeof platforms)[keyof typeof platforms] = platforms.web
) => {
  const directory = new URL(`../../${notesFolder(platform)}`, import.meta.url);
  const input = readInput(platform);
  const { notes } = input;
  const { unknown, ...changelog } = buildChangelog({ ...input, pages });

  // The registry asks for this version of the package, so it is the registry's version too.
  const version = registryVersions[platform.main];

  // Notes may be written before the commit that sets their version.
  const misnamed = unknown.filter((name) => name !== version);

  if (misnamed.length > 0) {
    throw new Error(
      `No release matches these changelog notes: ${misnamed.join(", ")}. Name the file after a version of @erbium-ui/${platform.main}.`
    );
  }

  return {
    ...changelog,
    files: [...notes.keys()].map((name) => new URL(`${name}.md`, directory)),
    version,
  };
};
