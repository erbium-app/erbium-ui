import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, it, vi } from "vite-plus/test";
import type { TestContext } from "vite-plus/test";

import { documentation } from "#discovery";
import { revision, snapshotFor } from "#revision";

const bin = path.resolve(import.meta.dirname, "../dist/index.js");
const nativeUrl = "https://ui.erbium.app/r/native";

const sourcePaths = { "@/*": ["./src/*"] };

/** An Expo app that has never seen shadcn. */
const nativeProject = async (
  onTestFinished: TestContext["onTestFinished"],
  paths: Record<string, string[]> = sourcePaths
) => {
  const project = await mkdtemp(path.join(tmpdir(), "erbium-native-"));
  onTestFinished(async () => {
    await rm(project, { recursive: true, force: true });
  });
  await Promise.all([
    writeFile(
      path.join(project, "package.json"),
      JSON.stringify({ dependencies: { "react-native": "1.0.0" }, name: "app" })
    ),
    writeFile(
      path.join(project, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { paths } })
    ),
  ]);

  const run = (...command: string[]) => {
    const { status, stderr, stdout } = spawnSync(
      process.execPath,
      [bin, ...command, "--cwd", project],
      { encoding: "utf-8" }
    );

    return { output: stdout + stderr, status };
  };

  const read = async (file: string) =>
    await readFile(path.join(project, file), "utf-8");

  return { project, read, run };
};

describe("erbium init --native", () => {
  it("sets up a project that has no components.json", async ({
    onTestFinished,
  }) => {
    const { read, run } = await nativeProject(onTestFinished);
    const { output, status } = run("init", "--native", "--agents");

    assert.equal(status, 0, output);
    const config = await read("components.json");
    assert.match(config, /"@erbium": "[^"]+\/r\/native\/\{name\}\.json"/u);
    assert.doesNotMatch(config, /erbium-examples/u);
    // Where the styles item installs it.
    assert.match(config, /"css": "src\/styles\/globals\.css"/u);
    assert.match(await read("erbium.config.json"), new RegExp(nativeUrl, "u"));
    assert.match(
      await read(".agents/skills/erbium-ui/SKILL.md"),
      /docs\/native\/installation\.md/u
    );

    // Running it again changes nothing.
    assert.match(run("init", "--native").output, /Erbium is configured/u);
    assert.equal(await read("components.json"), config);
  });

  it("installs into the aliases it wrote", async ({ onTestFinished }) => {
    const { project, read, run } = await nativeProject(onTestFinished);
    const registry = path.join(project, "registry");

    const snapshot = snapshotFor("@erbium/button", {
      files: [
        {
          content:
            'import { cn } from "@/registry/erbium/lib/erbium-utils";\nexport const Button = cn;\n',
          path: "button.tsx",
          target: "@ui/button.tsx",
          type: "registry:ui",
        },
      ],
      name: "button",
      type: "registry:ui",
    });

    const digest = revision(snapshot);
    await mkdir(path.join(registry, "revisions"), { recursive: true });
    await Promise.all([
      writeFile(
        path.join(registry, "revisions", `${digest}.json`),
        JSON.stringify(snapshot)
      ),
      writeFile(
        path.join(registry, "index.json"),
        JSON.stringify({ items: { "@erbium/button": digest }, version: 1 })
      ),
    ]);

    run("init", "--native", "--registry", registry);
    const { output, status } = run("add", "button");

    assert.equal(status, 0, output);
    assert.match(
      await read("src/components/ui/button.tsx"),
      /from "@\/lib\/erbium-utils"/u
    );
  });

  it("moves a project from the web registry and keeps the rest", async ({
    onTestFinished,
  }) => {
    const { project, read, run } = await nativeProject(onTestFinished);
    await writeFile(
      path.join(project, "components.json"),
      JSON.stringify({
        aliases: { components: "@/parts" },
        registries: {
          "@erbium": "https://ui.erbium.app/r/ui/{name}.json",
          "@own": "https://example.com/{name}.json",
        },
      })
    );

    assert.equal(run("init", "--native").status, 0);
    const config = await read("components.json");
    assert.match(config, /r\/native\/\{name\}/u);
    assert.match(config, /@own/u);
    assert.match(config, /@\/parts/u);
  });

  it("asks for the alias and leaves nothing behind", async ({
    onTestFinished,
  }) => {
    const { project, run } = await nativeProject(onTestFinished, {});
    const { output, status } = run("init", "--native");

    assert.notEqual(status, 0);
    assert.match(output, /compilerOptions\.paths/u);
    await assert.rejects(access(path.join(project, "components.json")));
  });

  it("is what a React Native project is told to run", async ({
    onTestFinished,
  }) => {
    const { run } = await nativeProject(onTestFinished);

    assert.match(run("add", "button").output, /erbium init --native/u);
  });
});

describe("erbium docs", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("opens the page of the project's platform", async () => {
    const pages = [
      "/docs/components/button",
      "/docs/native/components/button",
    ].map((route) => ({
      markdownUrl: `https://ui.erbium.app${route}.md`,
      title: "Button",
      route,
    }));

    vi.stubGlobal(
      "fetch",
      vi
        .fn<(url: URL) => Promise<Response>>()
        .mockImplementation(
          async ({ pathname }) =>
            await Promise.resolve(
              pathname === "/api/docs.json"
                ? Response.json({ pages })
                : new Response(pathname)
            )
        )
    );

    const site = "https://ui.erbium.app";

    assert.equal(
      await documentation("button", site),
      "/docs/components/button.md"
    );
    assert.equal(
      await documentation("button", site, true),
      "/docs/native/components/button.md"
    );
    assert.equal(
      await documentation("/docs/native/components/button", site),
      "/docs/native/components/button.md"
    );
  });
});
