import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import * as Schema from "effect/Schema";
import { describe, it } from "vite-plus/test";
import type { TestContext } from "vite-plus/test";

import { revision, snapshotFor } from "#revision";
import { locateProject } from "#workspace";

const bin = path.resolve(import.meta.dirname, "../dist/index.js");

const isText = Schema.is(Schema.String);

type Files = Readonly<Record<string, Schema.Json>>;

const components = {
  aliases: { components: "@acme/ui/components", lib: "@acme/ui/lib" },
};

const tsconfig = {
  compilerOptions: { paths: { "@acme/ui/*": ["./src/*"] } },
};

const lock = { items: {}, version: 1 };

/** A repository with these files, where a string is written as it is and anything else as JSON. */
const repository = async (
  onTestFinished: TestContext["onTestFinished"],
  files: Files
) => {
  const root = await realpath(
    await mkdtemp(path.join(tmpdir(), "erbium-workspace-"))
  );

  onTestFinished(async () => {
    await rm(root, { recursive: true, force: true });
  });

  const write = async (file: string, content: Schema.Json) => {
    const absolute = path.join(root, file);
    await mkdir(path.dirname(absolute), { recursive: true });
    await writeFile(
      absolute,
      isText(content) ? content : JSON.stringify(content)
    );
  };

  await mkdir(path.join(root, ".git"));
  await Promise.all(
    Object.entries(files).map(async ([file, content]) => {
      await write(file, content);
    })
  );

  const located = async (from: string, settingUp = false) =>
    path.relative(root, await locateProject(path.join(root, from), settingUp));

  return { located, root, write };
};

const monorepo = {
  "apps/web/package.json": {
    dependencies: {
      "@acme/ui": "workspace:*",
      "@erbium-ui/icons": "^0.1.0",
      icons: "workspace:*",
    },
    name: "@acme/web",
  },
  "apps/other/package.json": {
    dependencies: { "@erbium-ui/icons": "^0.1.0" },
    name: "@acme/other",
  },
  "package.json": { name: "acme", workspaces: ["apps/*", "packages/*"] },
  "packages/ui/components.json": components,
  "packages/ui/package.json": {
    dependencies: { "@erbium-ui/icons": "^0.1.0", icons: "workspace:*" },
    name: "@acme/ui",
  },
  "packages/ui/tsconfig.json": tsconfig,
} satisfies Files;

describe("finding the project", () => {
  it.for([
    { from: ".", name: "the root" },
    { from: "apps/web", name: "an app" },
    { from: "packages/ui", name: "the package" },
  ])(
    "finds the only package in a workspace from $name",
    async ({ from }, { onTestFinished }) => {
      const { located } = await repository(onTestFinished, monorepo);
      assert.equal(await located(from), "packages/ui");
      assert.equal(await located(from, true), "packages/ui");
    }
  );

  it("finds a single app from inside its source", async ({
    onTestFinished,
  }) => {
    const { located } = await repository(onTestFinished, {
      "components.json": components,
      "package.json": { name: "app" },
      "src/pages/package.json": { type: "module" },
    });

    assert.equal(await located("src/pages"), "");
  });

  it("reads pnpm workspaces and skips excluded packages", async ({
    onTestFinished,
  }) => {
    const { located } = await repository(onTestFinished, {
      ...monorepo,
      "package.json": { name: "acme" },
      "packages/old/components.json": components,
      "packages/old/package.json": { name: "@acme/old" },
      "pnpm-workspace.yaml":
        'packages:\n  # shared\n  - "packages/*"\n  - apps/*\n  - "!packages/old"\ncatalog:\n  react: ^19.0.0\n',
    });

    assert.equal(await located("."), "packages/ui");
  });

  it("prefers the package that tracks source over an app that only configures shadcn", async ({
    onTestFinished,
  }) => {
    const { located } = await repository(onTestFinished, {
      ...monorepo,
      "apps/web/components.json": components,
      "packages/ui/.erbium/lock.json": lock,
    });

    assert.equal(await located("."), "packages/ui");
    assert.equal(await located("apps/web"), "packages/ui");
    // Setting up starts where you are, so an app can track source of its own.
    assert.equal(await located("apps/web", true), "apps/web");
  });

  it("asks which package is meant, unless the root config says", async ({
    onTestFinished,
  }) => {
    const { located, write } = await repository(onTestFinished, {
      ...monorepo,
      "packages/admin/.erbium/lock.json": lock,
      "packages/admin/components.json": components,
      "packages/admin/package.json": { name: "@acme/admin" },
      "packages/ui/.erbium/lock.json": lock,
    });

    await assert.rejects(
      located("."),
      /Several packages use Erbium: packages\/admin, packages\/ui\. Pass one with --cwd, or set "project"/u
    );
    assert.equal(await located("packages/admin"), "packages/admin");

    await write("erbium.config.json", { project: "packages/ui" });
    assert.equal(await located("."), "packages/ui");
    assert.equal(await located("packages/admin"), "packages/admin");

    await write("erbium.config.json", { project: "apps/web" });
    await assert.rejects(located("."), /which has no components\.json/u);
  });
});

describe("commands from the repository root", () => {
  it("installs into the package and moves the apps that use it", async ({
    onTestFinished,
  }) => {
    const { root, write } = await repository(onTestFinished, {
      ...monorepo,
      "erbium.config.json": { registry: "./registry" },
    });

    const release = async (dependency: string) => {
      const snapshot = snapshotFor("@erbium/icon", {
        dependencies: [dependency],
        files: [
          {
            content: `export const from = "${dependency}";\n`,
            path: "icon.tsx",
            target: "@ui/icon.tsx",
            type: "registry:ui",
          },
        ],
        name: "icon",
        type: "registry:ui",
      });

      const digest = revision(snapshot);
      await write(`registry/revisions/${digest}.json`, snapshot);
      await write("registry/index.json", {
        items: { "@erbium/icon": digest },
        version: 1,
      });
    };

    const run = (...command: string[]) =>
      execFileSync(process.execPath, [bin, ...command], {
        cwd: root,
        encoding: "utf-8",
      });

    // The registry comes from the config at the root, relative to that config.
    await release("icons");
    assert.match(run("add", "icon"), /^Project: packages\/ui\n/u);
    assert.match(
      await readFile(
        path.join(root, "packages/ui/src/components/ui/icon.tsx"),
        "utf-8"
      ),
      /icons/u
    );
    run("check");

    await release("@erbium-ui/icons@^0.1.2");
    const plan = run("update", "--dry-run");
    assert.match(
      plan,
      /Would install @erbium-ui\/icons@\^0\.1\.2, @erbium-ui\/icons@\^0\.1\.2 in apps\/web\./u
    );
    assert.match(plan, /Remove it from this package, apps\/web once/u);

    run("update", "--skip-install");

    const check = spawnSync(process.execPath, [bin, "check"], {
      cwd: root,
      encoding: "utf-8",
    });

    assert.notEqual(check.status, 0);
    assert.match(check.stdout, /@erbium-ui\/icons@\^0\.1\.2 in apps\/web/u);
  });

  it("keeps the project setting when it saves a registry", async ({
    onTestFinished,
  }) => {
    const { root } = await repository(onTestFinished, {
      "components.json": components,
      "erbium.config.json": { project: "." },
      "package.json": { name: "app" },
      "tsconfig.json": tsconfig,
    });

    execFileSync(process.execPath, [bin, "init", "--registry", "./registry"], {
      cwd: root,
    });

    assert.deepEqual(
      JSON.parse(
        await readFile(path.join(root, "erbium.config.json"), "utf-8")
      ),
      { project: ".", registry: "./registry" }
    );
  });
});
