import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  access,
  mkdtemp,
  mkdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, it } from "vite-plus/test";
import type { TestContext } from "vite-plus/test";

import { revision, snapshotFor } from "#revision";

const bin = path.resolve(import.meta.dirname, "../dist/index.js");

interface Item {
  name: string;
  files: readonly (readonly [target: string, content: string])[];
  needs?: readonly string[];
  packages?: readonly string[];
}

const definition = ({ name, files, needs = [], packages = [] }: Item) => ({
  dependencies: packages,
  type: "registry:ui",
  registryDependencies: needs.map((dependency) => `@erbium/${dependency}`),
  files: files.map(([target, content]) => ({
    path: target.slice(target.indexOf("/") + 1),
    type: "registry:ui",
    target,
    content,
  })),
  name,
});

/** An app inside a workspace, with an empty registry beside it. */
const workspace = async (onTestFinished: TestContext["onTestFinished"]) => {
  const root = await mkdtemp(path.join(tmpdir(), "erbium-install-"));
  onTestFinished(async () => {
    await rm(root, { recursive: true, force: true });
  });
  const project = path.join(root, "packages", "app");
  const registry = path.join(root, "registry");
  await mkdir(path.join(project, "src"), { recursive: true });
  await mkdir(path.join(registry, "revisions"), { recursive: true });
  await Promise.all([
    writeFile(
      path.join(project, "package.json"),
      JSON.stringify({ name: "app" })
    ),
    writeFile(
      path.join(project, "components.json"),
      JSON.stringify({
        tsx: true,
        aliases: { components: "@app/components", lib: "@app/lib" },
      })
    ),
    writeFile(
      path.join(project, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { paths: { "@app/*": ["./src/*"] } } })
    ),
  ]);

  const release = async (...items: Item[]) => {
    const entries = await Promise.all(
      items.map(async (item) => {
        const id = `@erbium/${item.name}`;
        const snapshot = snapshotFor(id, definition(item));
        const digest = revision(snapshot);
        await writeFile(
          path.join(registry, "revisions", `${digest}.json`),
          JSON.stringify(snapshot)
        );

        return [id, digest] as const;
      })
    );

    await writeFile(
      path.join(registry, "index.json"),
      JSON.stringify({ version: 1, items: Object.fromEntries(entries) })
    );
  };

  const run = (...command: string[]) =>
    execFileSync(process.execPath, [bin, ...command, "--cwd", project], {
      encoding: "utf-8",
    });

  const fail = (...command: string[]) =>
    spawnSync(process.execPath, [bin, ...command, "--cwd", project], {
      encoding: "utf-8",
    });

  const from = (...command: string[]) =>
    run(...command, "--registry", registry);

  const read = async (file: string) =>
    await readFile(path.join(project, file), "utf-8");

  return { root, project, registry, release, run, fail, from, read };
};

const classes = 'export const buttonClass = "button";\n';

const button =
  'import { buttonClass } from "@/registry/erbium/lib/classes/button.js";\n' +
  'import { Chart } from "@/registry/erbium/charts/chart";\n' +
  "export const Button = [buttonClass, Chart];\n";

const catalogItems: Item[] = [
  { name: "button-classes", files: [["@lib/classes/button.ts", classes]] },
  {
    name: "chart",
    files: [["@components/charts/chart.tsx", "export const Chart = 1;\n"]],
  },
  {
    name: "button",
    needs: ["button-classes", "chart"],
    files: [["@ui/button.tsx", button]],
  },
];

const slider = (content: string, range: string): Item => ({
  files: [["@ui/slider.tsx", content]],
  name: "slider",
  packages: [`@erbium-ui/react@${range}`],
});

const icon = (version: number, dependency: string): Item => ({
  files: [["@ui/icon.tsx", `export const Icon = ${version};\n`]],
  name: "icon",
  packages: [dependency],
});

const iconUser = (name: string, range: string, needs: string[] = []): Item => ({
  files: [[`@ui/${name}.tsx`, "export {};\n"]],
  packages: [`@erbium-ui/icons@${range}`],
  name,
  needs,
});

const historyEntry = (date: string, motion: string | null) => ({
  changes: { "@erbium/motion": motion },
  commit: date,
  date,
});

const markedUser = (name: string, range: string): Item => ({
  files: [[`@ui/${name}.tsx`, "export {};\n"]],
  packages: [`marked@${range}`],
  name,
});

/** Declares the primitives' package in the project at a range. */
const declareReact = async (project: string, range: string) => {
  await writeFile(
    path.join(project, "package.json"),
    JSON.stringify({
      dependencies: { "@erbium-ui/react": range },
      name: "app",
    })
  );
};

describe("erbium CLI installs", () => {
  it("writes chart imports and drops the extensions package exports cannot resolve", async ({
    onTestFinished,
  }) => {
    const { release, from, read, run } = await workspace(onTestFinished);
    await release(...catalogItems);
    from("add", "button");

    const installed = await read("src/components/ui/button.tsx");
    assert.match(installed, /"@app\/lib\/classes\/button";/u);
    assert.match(installed, /"@app\/components\/charts\/chart";/u);
    assert.match(
      run("check", "--only", "config,provenance,imports"),
      /imports: passed/u
    );
  });

  it.for([
    { group: "blocks", alias: null, directory: "blocks" },
    { group: "blocks", alias: "@app/patterns", directory: "patterns" },
    { group: "editor", alias: null, directory: "editor" },
    { group: "editor", alias: "@app/rich-text", directory: "rich-text" },
  ])(
    "installs $group under $directory",
    async ({ group, alias, directory }, { onTestFinished }) => {
      const { project, release, from, read, run } =
        await workspace(onTestFinished);

      if (alias !== null) {
        await writeFile(
          path.join(project, "components.json"),
          JSON.stringify({
            aliases: { components: "@app/components", [group]: alias },
          })
        );
      }

      await release(
        {
          name: "block",
          files: [[`@${group}/block.tsx`, "export const Block = 1;\n"]],
        },
        {
          name: "consumer",
          needs: ["block"],
          files: [
            [
              "@ui/consumer.tsx",
              `export { Block } from "@/registry/erbium/components/${group}/block";\n`,
            ],
          ],
        }
      );

      from("add", "consumer");

      assert.equal(
        await read(`src/${directory}/block.tsx`),
        "export const Block = 1;\n"
      );
      assert.equal(
        await read("src/components/ui/consumer.tsx"),
        `export { Block } from "@app/${directory}/block";\n`
      );
      assert.match(
        run("check", "--only", "config,provenance,imports"),
        /imports: passed/u
      );
    }
  );

  it("adopts a shadcn install that kept the extensions", async ({
    onTestFinished,
  }) => {
    const { project, release, from, read } = await workspace(onTestFinished);
    await release(...catalogItems);

    const shadcn = button
      .replace("@/registry/erbium/lib/", "@app/lib/")
      .replace("@/registry/erbium/charts/", "@app/components/charts/");

    await Promise.all(
      [
        ["src/lib/classes/button.ts", classes],
        ["src/components/charts/chart.tsx", "export const Chart = 1;\n"],
        ["src/components/ui/button.tsx", shadcn],
      ].map(async ([file = "", content = ""]) => {
        await mkdir(path.dirname(path.join(project, file)), {
          recursive: true,
        });
        await writeFile(path.join(project, file), content);
      })
    );

    from("adopt", "button");
    assert.equal(await read("src/components/ui/button.tsx"), shadcn);

    // Naming the item moves it to the managed form without losing track of it.
    from("update", "button");
    assert.match(
      await read("src/components/ui/button.tsx"),
      /classes\/button";/u
    );
  });

  it("uses the package manager the workspace root declares", async ({
    onTestFinished,
  }) => {
    const { root, release, from } = await workspace(onTestFinished);
    await release({
      name: "chart",
      files: [["@ui/chart.tsx", "export const Chart = 1;\n"]],
    });
    const manifest = path.join(root, "package.json");
    const plan = () => from("add", "chart", "--dry-run", "--json");

    await writeFile(path.join(root, "bun.lock"), "");
    assert.match(plan(), /"manager": "bun"/u);

    await writeFile(
      manifest,
      JSON.stringify({ devEngines: { packageManager: { name: "pnpm" } } })
    );
    assert.match(plan(), /"manager": "pnpm"/u);

    await writeFile(manifest, JSON.stringify({ packageManager: "yarn@4.0.0" }));
    assert.match(plan(), /"manager": "yarn"/u);
  });

  it("raises a declared package range the new source needs", async ({
    onTestFinished,
  }) => {
    const { project, release, from, run, fail, read } =
      await workspace(onTestFinished);

    await declareReact(project, "^0.2.0");
    await release(slider("export const Slider = 1;\n", "^0.2.0"));
    from("add", "slider", "--skip-install");
    await release(slider("export const Slider = 2;\n", "^0.3.0"));

    assert.match(
      from("update", "--dry-run"),
      /Would install @erbium-ui\/react@\^0\.3\.0/u
    );
    assert.match(
      from("update", "--skip-install"),
      /Install separately: @erbium-ui\/react@\^0\.3\.0/u
    );
    assert.match(await read("src/components/ui/slider.tsx"), /Slider = 2/u);
    assert.match(
      fail("check").stdout,
      /Missing or outdated package declarations\. Install @erbium-ui\/react@\^0\.3\.0/u
    );

    // A newer range is the project's own choice, and so is a catalog with nothing installed.
    await declareReact(project, "^0.3.1");
    run("check");
    await declareReact(project, "catalog:");
    run("check");
  });

  it("looks behind a link or catalog entry at the installed version", async ({
    onTestFinished,
  }) => {
    const { root, project, release, from, run, fail } =
      await workspace(onTestFinished);

    // Where a workspace link or a hoisted catalog package ends up.
    const installed = path.join(root, "node_modules/@erbium-ui/react");
    await mkdir(installed, { recursive: true });

    const install = async (version: string) => {
      await writeFile(
        path.join(installed, "package.json"),
        JSON.stringify({ name: "@erbium-ui/react", version })
      );
    };

    await writeFile(
      path.join(project, "package.json"),
      JSON.stringify({
        dependencies: { "@erbium-ui/react": "workspace:*" },
        name: "app",
      })
    );
    await install("0.2.0");
    await release(slider("export const Slider = 1;\n", "^0.3.0"));

    const stale =
      /@erbium-ui\/react is declared as workspace:\*, which is 0\.2\.0; the registry needs \^0\.3\.0/u;

    assert.match(from("add", "slider"), stale);
    assert.match(fail("check").stdout, stale);

    await install("0.3.1");
    assert.doesNotMatch(run("check"), /is declared as/u);

    // Later than what was asked for, but not known to work with it.
    await install("0.4.0");
    assert.match(run("check"), /the registry requests \^0\.3\.0/u);
  });

  it("accepts any version from the minimum an item asks for", async ({
    onTestFinished,
  }) => {
    const { project, release, from, run } = await workspace(onTestFinished);

    await declareReact(project, "4.7.1");
    await release(slider("export const Slider = 1;\n", ">=4.1.0"));
    assert.doesNotMatch(from("add", "slider"), /is declared as/u);

    for (const range of ["4.1.0", "~4.7.0", "^5.0.0"]) {
      // oxlint-disable-next-line no-await-in-loop, react-doctor/async-await-in-loop -- each check reads the range declared before it.
      await declareReact(project, range);
      assert.doesNotMatch(run("check"), /is declared as/u);
    }

    await declareReact(project, "4.0.9");
    assert.match(run("check"), /the registry requests >=4\.1\.0/u);
  });

  it("names a package the updated items stopped using", async ({
    onTestFinished,
  }) => {
    const { project, release, from } = await workspace(onTestFinished);

    await writeFile(
      path.join(project, "package.json"),
      JSON.stringify({ dependencies: { icons: "workspace:*" }, name: "app" })
    );
    await release(icon(1, "icons"));
    from("add", "icon");
    await release(icon(2, "@erbium-ui/icons@^0.1.0"));

    const plan = from("update", "--dry-run");
    assert.match(plan, /No installed item uses icons any more/u);
    assert.match(plan, /Would install @erbium-ui\/icons@\^0\.1\.0/u);
  });

  it("adds an item that needs a later compatible version than the others", async ({
    onTestFinished,
  }) => {
    const { registry, release, from, fail } = await workspace(onTestFinished);

    await release(iconUser("badge", "^0.1.0"));
    from("add", "badge", "--skip-install");

    await release(iconUser("badge", "^0.1.2"), iconUser("alert", "^0.1.2"));
    assert.match(
      from("add", "alert", "--dry-run"),
      /Would install @erbium-ui\/icons@\^0\.1\.2/u
    );

    await release(iconUser("badge", "^0.2.0"), iconUser("alert", "^0.2.0"));
    assert.match(
      fail("add", "alert", "--dry-run", "--registry", registry).stderr,
      /different ranges of @erbium-ui\/icons: \^0\.1\.0 \(@erbium\/badge\), \^0\.2\.0 \(@erbium\/alert\)/u
    );
  });

  it("accepts a later patch of a tilde range beside the earlier one", async ({
    onTestFinished,
  }) => {
    const { release, from } = await workspace(onTestFinished);
    await release(markedUser("badge", "~18.4.0"));
    from("add", "badge", "--skip-install");

    await release(
      markedUser("badge", "~18.4.0"),
      markedUser("alert", "~18.4.4")
    );
    assert.match(from("add", "alert", "--dry-run"), /marked@~18\.4\.4/u);
  });

  it("updates past a retired item that asked for an older package", async ({
    onTestFinished,
  }) => {
    const { root, project, registry, release, from, run, read } =
      await workspace(onTestFinished);

    // oxlint-disable-next-line sonarjs/no-os-command-from-path -- git's location differs per machine, so it comes from PATH.
    execFileSync("git", ["init", "--quiet"], { cwd: root });

    // `field` needs `motion`, which a later release renames to `items`.
    await release(
      iconUser("motion", "^0.1.0"),
      iconUser("field", "^0.1.0", ["motion"])
    );
    from("add", "field", "--skip-install");
    await writeFile(
      path.join(project, "src/own.ts"),
      'import "@app/components/ui/motion";\n'
    );

    await release(
      iconUser("items", "^0.2.0"),
      iconUser("field", "^0.2.0", ["items"])
    );

    await writeFile(
      path.join(registry, "history.json"),
      JSON.stringify([
        historyEntry("2026-02-03", null),
        historyEntry("2026-01-01", "0".repeat(64)),
      ])
    );

    const output = from("update", "--skip-install");
    assert.match(
      output,
      /motion was removed from the registry on 2026-02-03\./u
    );
    assert.match(
      output,
      /Still imported by:\n {2}packages\/app\/src\/own\.ts/u
    );
    assert.match(output, /erbium remove @erbium\/motion/u);
    assert.match(output, /\/docs\/changelog/u);
    assert.doesNotMatch(await read(".erbium/lock.json"), /\^0\.1\.0/u);

    run("remove", "motion");
    assert.doesNotMatch(await read(".erbium/lock.json"), /@erbium\/motion/u);
  });

  it("removes retired items but keeps edited files and needed items", async ({
    onTestFinished,
  }) => {
    const { project, release, from, run, fail, read } =
      await workspace(onTestFinished);

    const styles: Item = {
      name: "styles",
      files: [
        ["@lib/styles.ts", "export const styles = 1;\n"],
        ["@lib/extra.ts", "export const extra = 1;\n"],
      ],
    };

    const card: Item = {
      name: "card",
      needs: ["styles"],
      files: [["@ui/card.tsx", "export const Card = 1;\n"]],
    };

    await release(styles, card);
    from("add", "card");

    const blocked = fail("remove", "styles");
    assert.notEqual(blocked.status, 0);
    assert.match(
      blocked.stdout + blocked.stderr,
      /@erbium\/card requires @erbium\/styles/u
    );

    await release({
      name: "card",
      files: [["@ui/card.tsx", "export const Card = 2;\n"]],
    });
    assert.match(from("update"), /erbium remove @erbium\/styles/u);

    const edited = "export const extra = 2;\n";
    await writeFile(path.join(project, "src/lib/extra.ts"), edited);

    assert.match(
      run("remove", "styles", "--dry-run"),
      /1 source files would be deleted/u
    );
    await access(path.join(project, "src/lib/styles.ts"));

    assert.match(run("remove", "styles"), /Kept src\/lib\/extra\.ts/u);
    await assert.rejects(access(path.join(project, "src/lib/styles.ts")));
    assert.equal(await read("src/lib/extra.ts"), edited);
    assert.doesNotMatch(await read(".erbium/lock.json"), /@erbium\/styles/u);
    assert.match(run("check"), /provenance: passed/u);

    const unknown = fail("remove", "styles");
    assert.notEqual(unknown.status, 0);
    assert.match(unknown.stdout + unknown.stderr, /is not tracked/u);
  });

  it("builds a catalog whose items import charts", async ({
    onTestFinished,
  }) => {
    const { root, run } = await workspace(onTestFinished);
    const catalog = path.join(root, "catalog.json");
    await writeFile(
      catalog,
      JSON.stringify({ name: "erbium", items: catalogItems.map(definition) })
    );

    assert.match(
      run(
        "registry",
        "build",
        catalog,
        "--no-site",
        "--out",
        path.join(root, "out")
      ),
      /Built 3 items/u
    );
  });
});
