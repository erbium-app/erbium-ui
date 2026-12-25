import { spawnSync } from "node:child_process";
import path from "node:path";

import * as Schema from "effect/Schema";

import { readText } from "#project";
import type { LockedItem } from "#project";
import { parseJson } from "#revision";
import { exists, manifestFile, repositoryPackages } from "#workspace";

const packageName =
  /^(?<name>@[a-z\d][a-z\d._-]*\/[a-z\d][a-z\d._-]*|[a-z\d][a-z\d._-]*)(?:@(?<range>[^\s]+))?$/iu;

const declaredManager = Schema.Struct({ name: Schema.String });

const managerManifest = Schema.decodeUnknownSync(
  Schema.Struct({
    packageManager: Schema.optionalKey(Schema.String),
    devEngines: Schema.optionalKey(
      Schema.Struct({
        packageManager: Schema.optionalKey(
          Schema.Union([declaredManager, Schema.NonEmptyArray(declaredManager)])
        ),
      })
    ),
  })
);

const lockfiles = [
  ["bun.lock", "bun"],
  ["bun.lockb", "bun"],
  ["pnpm-lock.yaml", "pnpm"],
  ["yarn.lock", "yarn"],
  ["package-lock.json", "npm"],
] as const;

const packageManifest = Schema.decodeUnknownSync(
  Schema.Struct({
    name: Schema.optionalKey(Schema.String),
    dependencies: Schema.optionalKey(
      Schema.Record(Schema.String, Schema.String)
    ),
    devDependencies: Schema.optionalKey(
      Schema.Record(Schema.String, Schema.String)
    ),
    peerDependencies: Schema.optionalKey(
      Schema.Record(Schema.String, Schema.String)
    ),
    optionalDependencies: Schema.optionalKey(
      Schema.Record(Schema.String, Schema.String)
    ),
  })
);

const packageSpecs = (specs: readonly string[]) =>
  specs.map((spec) => {
    const match = packageName.exec(spec);

    const name = match?.groups?.name;
    const range = match?.groups?.range;

    if (
      name === undefined ||
      (range !== undefined && !/^[~^*<>=|.\w+-]+$/u.test(range))
    ) {
      throw new Error(`Unsupported npm package specification: ${spec}`);
    }

    return { name, range };
  });

/** The same specifications without their ranges, so they still name what an item imports. */
export const withoutRanges = (specs: readonly string[]) =>
  packageSpecs(specs).map(({ name }) => name);

const versionRange =
  /^[~^]?(?<major>\d+)\.(?<minor>\d+)\.(?<patch>\d+)(?:-[\w.-]+)?$/u;

const versionParts = (range: string) => {
  const { major, minor, patch } = versionRange.exec(range)?.groups ?? {};

  return major === undefined
    ? undefined
    : [Number(major), Number(minor), Number(patch)];
};

/**
 * Whether a declared range starts below the one the registry requests. Tags, workspace links and
 * catalogs do not say a version, so they never count as behind here.
 */
const isBehind = (declared: string, requested: string) => {
  const [current, next] = [versionParts(declared), versionParts(requested)];

  if (current === undefined || next === undefined) {
    return false;
  }

  const position = next.findIndex((part, index) => part !== current[index]);

  return position !== -1 && (next[position] ?? 0) > (current[position] ?? 0);
};

/** The versions a caret range accepts: one major, or one minor below 1.0. */
const caretLine = (range: string) => {
  const [major = 0, minor = 0, patch = 0] = versionParts(range) ?? [];

  if (major > 0) {
    return `${major}`;
  }

  return minor > 0 ? `0.${minor}` : `0.0.${patch}`;
};

/** The versions a range accepts: a caret's line, or one minor for a tilde. */
const rangeLine = (range: string) => {
  const [major, minor] = versionParts(range) ?? [];

  return range.startsWith("~") ? `${major}.${minor}` : caretLine(range);
};

/** Whether a version is known to be in the requested range, so there is nothing to report. */
const satisfies = (version: string, requested: string): boolean => {
  if (requested.startsWith(">=")) {
    const minimum = requested.slice(2);

    return (
      versionParts(version) !== undefined &&
      versionParts(minimum) !== undefined &&
      !isBehind(version, minimum)
    );
  }

  const [current, wanted] = [versionParts(version), versionParts(requested)];

  if (
    current === undefined ||
    wanted === undefined ||
    isBehind(version, requested)
  ) {
    return false;
  }

  if (requested.startsWith("^")) {
    return caretLine(version) === caretLine(requested);
  }

  // A tilde range allows later patches, and a bare version only itself.
  return (
    current[0] === wanted[0] &&
    current[1] === wanted[1] &&
    (requested.startsWith("~") || current[2] === wanted[2])
  );
};

/**
 * The one range that satisfies two items, or `undefined` when none does. Items installed at
 * different times ask for different versions, and the later of two compatible ones serves both.
 */
const sharedRange = (left: string | undefined, right: string | undefined) => {
  if (left === undefined || right === undefined || left === right) {
    return { range: left ?? right };
  }

  const [operator] = left;

  const compatible =
    (operator === "^" || operator === "~") &&
    [left, right].every(
      (range) => range.startsWith(operator) && versionParts(range) !== undefined
    ) &&
    rangeLine(left) === rangeLine(right);

  return compatible
    ? { range: isBehind(left, right) ? right : left }
    : undefined;
};

const installedManifest = Schema.decodeUnknownSync(
  Schema.Struct({ version: Schema.optionalKey(Schema.String) })
);

/** The version of a package an import from this directory reaches, as Node looks it up. */
const installedVersion = async (
  directory: string,
  name: string
): Promise<string | undefined> => {
  const text = await readText(
    path.join(directory, "node_modules", name, manifestFile)
  );

  if (text !== undefined) {
    return installedManifest(parseJson(text)).version;
  }

  const parent = path.dirname(directory);

  return parent === directory
    ? undefined
    : await installedVersion(parent, name);
};

/*
 * A workspace package usually leaves the choice to its root, so look upwards and stop at the
 * repository root. The nearest declaration or lockfile wins.
 */
const packageManager = async (
  directory: string
): Promise<string | undefined> => {
  const text = await readText(path.join(directory, manifestFile));

  const manifest =
    text === undefined ? undefined : managerManifest(parseJson(text));

  const engine = manifest?.devEngines?.packageManager;

  const declared =
    manifest?.packageManager?.split("@")[0] ??
    (engine !== undefined && "name" in engine ? engine.name : engine?.[0].name);

  if (declared !== undefined) {
    return declared;
  }

  const present = await Promise.all(
    lockfiles.map(async ([file]) => await exists(path.join(directory, file)))
  );

  const locked = lockfiles.find((_entry, index) => present[index])?.[1];

  if (locked !== undefined) {
    return locked;
  }

  const parent = path.dirname(directory);

  return parent === directory || (await exists(path.join(directory, ".git")))
    ? undefined
    : await packageManager(parent);
};

interface Requirement {
  range: string | undefined;
  dev: boolean;
}

type Manifest = ReturnType<typeof packageManifest>;

/** What the items import, with one range per package. */
const requiredPackages = (items: Iterable<readonly [string, LockedItem]>) => {
  const required = new Map<string, Requirement>();
  const requiredBy = new Map<string, string>();

  for (const [id, item] of items) {
    const entries = [
      ...packageSpecs(item.devDependencies).map((entry) => ({
        ...entry,
        dev: true,
      })),
      ...packageSpecs(item.dependencies).map((entry) => ({
        ...entry,
        dev: false,
      })),
    ];

    for (const { name, range, dev } of entries) {
      const earlier = required.get(name);
      const shared = sharedRange(earlier?.range, range);

      if (shared === undefined) {
        throw new Error(
          `Registry items require different ranges of ${name}: ${earlier?.range} (${requiredBy.get(name)}), ${range} (${id}). Run erbium update without item names to move them together.`
        );
      }

      if (shared.range !== earlier?.range) {
        requiredBy.set(name, id);
      }

      required.set(name, {
        dev: dev && (earlier?.dev ?? true),
        range: shared.range,
      });
    }
  }

  return required;
};

/** Packages a manifest declares below the range the source needs, to install at that range. */
const outdatedPackages = (
  manifest: Manifest,
  declared: Readonly<Record<string, string>>,
  required: ReadonlyMap<string, Requirement>
) =>
  [...required].flatMap(([name, { range }]) => {
    const current = declared[name];

    return current !== undefined &&
      range !== undefined &&
      isBehind(current, range)
      ? [
          {
            name,
            dev:
              manifest.dependencies?.[name] === undefined &&
              manifest.devDependencies?.[name] !== undefined,
            spec: `${name}@${range}`,
          },
        ]
      : [];
  });

const bySection = (installs: readonly { dev: boolean; spec: string }[]) => ({
  dependencies: installs.flatMap(({ dev, spec }) => (dev ? [] : [spec])),
  devDependencies: installs.flatMap(({ dev, spec }) => (dev ? [spec] : [])),
});

const readManifest = async (directory: string) => {
  const text = await readText(path.join(directory, manifestFile));

  return text === undefined ? undefined : packageManifest(parseJson(text));
};

/** The other packages in the repository that depend on the project, such as the apps it serves. */
const dependents = async (root: string, project: string | undefined) => {
  if (project === undefined) {
    return [];
  }

  const { directories, root: repository } = await repositoryPackages(root);

  const manifests = await Promise.all(
    directories.map(async (directory) => ({
      directory,
      manifest: await readManifest(directory),
      name: path.relative(repository, directory) || ".",
    }))
  );

  return manifests.flatMap(({ directory, manifest, name }) => {
    const declared = {
      ...manifest?.optionalDependencies,
      ...manifest?.devDependencies,
      ...manifest?.dependencies,
    };

    return directory === root ||
      manifest === undefined ||
      !Object.hasOwn(declared, project)
      ? []
      : [{ declared, directory, manifest, name }];
  });
};

/** Compares what the items need with what the project, and the apps that use it, declare. */
export const packagePlan = async (
  root: string,
  items: Readonly<Record<string, LockedItem>>,
  previous: Iterable<LockedItem> = []
) => {
  const manifest = await readManifest(root);

  if (manifest === undefined) {
    throw new Error("Run Erbium in a project with package.json.");
  }

  const declared = {
    ...manifest.peerDependencies,
    ...manifest.optionalDependencies,
    ...manifest.devDependencies,
    ...manifest.dependencies,
  };

  const required = requiredPackages(Object.entries(items));

  const missing = [...required].flatMap(([name, { dev, range }]) =>
    Object.hasOwn(declared, name)
      ? []
      : [{ dev, name, spec: range === undefined ? name : `${name}@${range}` }]
  );

  // Source from a newer registry needs the newer package, so these install like missing ones.
  const outdated = outdatedPackages(manifest, declared, required);
  const raised = new Set(outdated.map(({ name }) => name));

  const differing = await Promise.all(
    [...required].map(async ([name, { range }]) => {
      const current = declared[name];

      if (
        current === undefined ||
        range === undefined ||
        range === current ||
        raised.has(name)
      ) {
        return [];
      }

      // A tag, link or catalog entry does not say its version, so ask the installed package.
      const installed =
        versionParts(current) === undefined
          ? await installedVersion(root, name)
          : undefined;

      if (satisfies(installed ?? current, range)) {
        return [];
      }

      const behind = installed !== undefined && isBehind(installed, range);

      return [
        {
          behind,
          message: behind
            ? `${name} is declared as ${current}, which is ${installed}; the registry needs ${range}. Update it where that points.`
            : `${name} is declared as ${current}; the registry requests ${range}.`,
        },
      ];
    })
  );

  const ranges = differing.flat();
  const apps = await dependents(root, manifest.name);

  const dropped = new Set(
    [...previous].flatMap((item) =>
      packageSpecs([...item.dependencies, ...item.devDependencies]).flatMap(
        ({ name }) => (required.has(name) ? [] : [name])
      )
    )
  );

  const unneeded = [...dropped].flatMap((name) => {
    const declaredIn = [
      ...(Object.hasOwn(declared, name) ? ["this package"] : []),
      ...apps.flatMap((app) =>
        Object.hasOwn(app.declared, name) ? [app.name] : []
      ),
    ];

    return declaredIn.length === 0 ? [] : [{ declaredIn, name }];
  });

  const manager = (await packageManager(root)) ?? "npm";

  if (!["npm", "bun", "pnpm", "yarn"].includes(manager)) {
    throw new Error(`Unsupported package manager: ${manager}`);
  }

  return {
    manager,
    behind: ranges.flatMap(({ behind, message }) => (behind ? [message] : [])),
    ranges: ranges.flatMap(({ behind, message }) => (behind ? [] : [message])),
    unneeded,
    ...bySection([...missing, ...outdated]),
    // Two copies of a shared package split its context and assets, so the apps move with it.
    apps: apps.flatMap((app) => {
      const installs = outdatedPackages(app.manifest, app.declared, required);

      return installs.length === 0
        ? []
        : [
            {
              directory: app.directory,
              name: app.name,
              ...bySection(installs),
            },
          ];
    }),
  };
};

export type PackagePlan = Awaited<ReturnType<typeof packagePlan>>;

/** Every install a plan makes, as text for messages. */
export const plannedInstalls = (packages: PackagePlan) => [
  ...packages.dependencies,
  ...packages.devDependencies,
  ...packages.apps.flatMap(({ dependencies, devDependencies, name }) =>
    [...dependencies, ...devDependencies].map((spec) => `${spec} in ${name}`)
  ),
];

export const installPackages = (root: string, packages: PackagePlan) => {
  const { manager } = packages;

  const install = (cwd: string, specs: string[], dev: boolean) => {
    if (specs.length === 0) {
      return;
    }

    const args = [
      manager === "npm" ? "install" : "add",
      ...(dev ? ["-D"] : []),
      "--",
      ...specs,
    ];

    const result = spawnSync(manager, args, {
      cwd,
      encoding: "utf-8",
      maxBuffer: 16 * 1024 * 1024,
    });

    if (result.status !== 0 || result.error !== undefined) {
      throw new Error(
        `${manager} failed to install ${specs.join(", ")}: ${result.error?.message ?? result.stderr}`
      );
    }
  };

  for (const { dependencies, devDependencies, directory } of [
    { ...packages, directory: root },
    ...packages.apps,
  ]) {
    install(directory, dependencies, false);
    install(directory, devDependencies, true);
  }
};
