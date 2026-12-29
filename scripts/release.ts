/*
 * Keeps npm in step with this repository. The registry deploys on every push to `main` and asks
 * for the version in `packages/react/package.json`, so npm has to have that version first.
 *
 *   (no flag)       publish each package whose version npm does not have
 *   --check         fail when npm is behind: a version to publish, or changes that need one
 *   --check --wait  the same, giving npm a few minutes to serve a version just published
 *   --notes         fail when a breaking change has no upgrade notes; the pre-push hook runs it
 *
 * `--check` looks for missing notes too, since the docs build stops on them after npm is done.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { readMissingNotes } from "#apps/docs/changelog";
import {
  describeCommit,
  packagesChanged,
  publishedPackages,
  readCommits,
  readVersionBumps,
} from "#apps/docs/commits";
import type { PublishedPackage } from "#apps/docs/commits";
import cliPackage from "#packages/cli/package.json" with { type: "json" };
import fontsPackage from "#packages/fonts/package.json" with { type: "json" };
import iconsPackage from "#packages/icons/package.json" with { type: "json" };
import reactNativePackage from "#packages/react-native/package.json" with { type: "json" };
import reactPackage from "#packages/react/package.json" with { type: "json" };

const root = path.dirname(import.meta.dirname);
const npmRegistry = "https://registry.npmjs.org/";
const packageName = (name: PublishedPackage) => `@erbium-ui/${name}`;

const run = (command: string, args: string[], cwd: string) => {
  execFileSync(command, args, { cwd, stdio: "inherit" });
};

const versions: Record<PublishedPackage, string> = {
  cli: cliPackage.version,
  fonts: fontsPackage.version,
  icons: iconsPackage.version,
  "react-native": reactNativePackage.version,
  react: reactPackage.version,
};

/** When npm published each version of a package. */
const publishTimes = async (
  name: PublishedPackage
): Promise<Record<string, string | undefined>> => {
  const response = await fetch(
    new URL(encodeURIComponent(packageName(name)), npmRegistry),
    { headers: { "cache-control": "no-cache" } }
  );

  if (response.status === 404) {
    return {};
  }

  if (!response.ok) {
    throw new Error(
      `npm returned HTTP ${String(response.status)} for ${packageName(name)}.`
    );
  }

  // oxlint-disable-next-line typescript/no-unsafe-assignment -- npm documents `time` in every package document.
  const { time }: { time: Record<string, string> } = await response.json();

  return time;
};

const inspect = async (name: PublishedPackage) => {
  const version = versions[name];
  const { [version]: publishedAt } = await publishTimes(name);

  if (publishedAt === undefined) {
    return { published: false, unreleased: [], name, version };
  }

  const commits = readCommits();

  const bump = readVersionBumps(name).findLast(
    (entry) => entry.version === version
  );

  const start = commits.findIndex(({ hash }) => hash === bump?.hash) + 1;

  const unreleased = commits
    .slice(start)
    .filter(
      ({ date, files, subject }) =>
        Date.parse(date) > Date.parse(publishedAt) &&
        describeCommit(subject) !== undefined &&
        packagesChanged(files).includes(name)
    );

  return { published: true, name, unreleased, version };
};

const inspectAll = async () =>
  await Promise.all(publishedPackages.map(inspect));

/** Says what to do about changes a published version cannot contain. */
const unreleasedReport = ({
  name,
  unreleased,
  version,
}: Awaited<ReturnType<typeof inspect>>) =>
  unreleased.length === 0
    ? []
    : [
        `${packageName(name)} ${version} is on npm without these changes. Raise the version in packages/${name}/package.json, commit it, then run \`vp run release\`:`,
        ...unreleased.map(
          ({ hash, subject }) => `  ${hash.slice(0, 7)} ${subject}`
        ),
      ];

const report = (problems: readonly string[], fine: string) => {
  if (problems.length > 0) {
    process.stderr.write(`${problems.join("\n")}\n`);
    process.exitCode = 1;

    return;
  }

  process.stdout.write(`${fine}\n`);
};

const check = async (wait: boolean) => {
  const deadline = Date.now() + (wait ? 5 * 60_000 : 0);
  let packages = await inspectAll();

  while (
    packages.some(({ published }) => !published) &&
    Date.now() < deadline
  ) {
    process.stdout.write("Waiting for npm to serve the new version…\n");
    // oxlint-disable-next-line no-await-in-loop -- each attempt follows the last.
    await delay(15_000);
    // oxlint-disable-next-line no-await-in-loop -- as above.
    packages = await inspectAll();
  }

  const problems = [
    ...readMissingNotes(),
    ...packages.flatMap((entry) =>
      entry.published
        ? unreleasedReport(entry)
        : [
            `${packageName(entry.name)} ${entry.version} is not on npm. Run \`vp run release\`, then deploy again.`,
          ]
    ),
  ];

  report(problems, "npm has every version this commit needs.");
};

const publish = async () => {
  const packages = await inspectAll();
  const pending = packages.filter(({ published }) => !published);

  process.stdout.write(
    packages
      .flatMap(unreleasedReport)
      .map((line) => `${line}\n`)
      .join("")
  );

  if (pending.length === 0) {
    process.stdout.write("No new versions to publish.\n");

    return;
  }

  for (const { name } of pending) {
    const folder = `packages/${name}`;

    // The changelog dates a version by its commit, and the tarball has to match that commit.
    if (
      // oxlint-disable-next-line sonarjs/no-os-command-from-path -- git has no fixed install path.
      execFileSync("git", ["status", "--porcelain", "--", folder], {
        cwd: root,
        encoding: "utf-8",
      }).length > 0
    ) {
      throw new Error(`Commit the changes in ${folder} before publishing it.`);
    }
  }

  // npm runs outside the Bun workspace, whose devEngines would block it.
  const outside = tmpdir();

  try {
    run("npm", ["whoami", "--registry", npmRegistry], outside);
  } catch (error) {
    throw new Error(
      `Sign in with (cd /tmp && npm login --registry ${npmRegistry}), then run this again.`,
      { cause: error }
    );
  }

  const output = path.join(root, "dist");
  mkdirSync(output, { recursive: true });

  for (const { name, version } of pending) {
    const folder = path.join(root, "packages", name);
    run("vp", ["run", "test"], folder);
    run("vp", ["pm", "pack", "--pack-destination", output], folder);
    run(
      "npm",
      [
        "publish",
        path.join(output, `erbium-ui-${name}-${version}.tgz`),
        "--access",
        "public",
        "--registry",
        npmRegistry,
      ],
      outside
    );
  }

  process.stdout.write(
    "Published. npm can take a few minutes to serve a new version; deploys wait for it.\n"
  );
};

if (process.argv.includes("--notes")) {
  report(readMissingNotes(), "Every breaking change has upgrade notes.");
} else if (process.argv.includes("--check")) {
  await check(process.argv.includes("--wait"));
} else {
  await publish();
}
