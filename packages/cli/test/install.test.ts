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

import { revision, snapshotFor } from "../src/revision.ts";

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

    const declare = async (range: string) => {
      await writeFile(
        path.join(project, "package.json"),
        JSON.stringify({
          dependencies: { "@erbium-ui/react": range },
          name: "app",
        })
      );
    };

    await declare("^0.2.0");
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

    // A newer range, a tag, or a catalog is the project's own choice.
    await declare("^0.3.1");
    run("check");
    await declare("catalog:");
    run("check");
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
