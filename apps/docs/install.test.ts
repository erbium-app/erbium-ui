import {
  installPath,
  installedImport,
  withInstalledImports,
} from "@erbium/showcase/docs/install";
import { showcaseUsageSource } from "@erbium/showcase/docs/metadata";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { installableItems, installation } from "./src/build/content/install.ts";
import { registrySource } from "./src/components/installation-source.ts";

describe("install paths", () => {
  it.each([
    ["@ui/button.tsx", "@/components/ui/button"],
    ["@lib/classes/button.ts", "@/lib/classes/button"],
    ["@blocks/trace.tsx", "@/blocks/trace"],
    ["@editor/editor.tsx", "@/editor/editor"],
    ["@components/charts/chart.tsx", "@/components/charts/chart"],
  ])("imports %s from %s", (target, specifier) => {
    expect(installedImport(installPath(target))).toBe(specifier);
  });

  it("rewrites the registry's import paths and drops their extensions", () => {
    expect(
      withInstalledImports(
        `import { a } from "@/registry/erbium/lib/classes/button.js";\nimport { b } from "@/registry/erbium/components/blocks/trace";\nimport { c } from "@/registry/erbium/ui/icon.jsx";`
      )
    ).toBe(
      `import { a } from "@/lib/classes/button";\nimport { b } from "@/blocks/trace";\nimport { c } from "@/components/ui/icon";`
    );
  });

  it("shows blocks in examples at a path that resolves", () => {
    expect(showcaseUsageSource("src/trace/variants/line.tsx")).toContain(
      'from "@/blocks/trace"'
    );
  });
});

/** The specifiers of a file's imports and re-exports, which start or end at the line's edge. */
const imported = (code: string) =>
  code
    .split("\n")
    .filter((line) => /^(?:import|export|\}) /u.test(line))
    .flatMap(
      (line) => / from "(?<name>[^"]+)";$/u.exec(line)?.groups?.name ?? []
    );

/** A package's name, without the version range after it. */
const packageName = (spec: string) => {
  const version = spec.indexOf("@", 1);

  return version === -1 ? spec : spec.slice(0, version);
};

describe("manual installation", () => {
  it("lists every file and package that the copied source imports", () => {
    const missing = installableItems.flatMap((name) => {
      const { files, packages, shared } = installation(name);

      const paths = new Set(
        [...files, ...shared].map(({ path }) => installedImport(path))
      );

      return files
        .flatMap(({ code }) => imported(code))
        .filter((specifier) =>
          specifier.startsWith("@/")
            ? !paths.has(specifier)
            : !/^react(?:-dom)?(?:\/|$)/u.test(specifier) &&
              !packages.some((spec) =>
                `${specifier}/`.startsWith(`${packageName(spec)}/`)
              )
        )
        .map((specifier) => `${name}: ${specifier}`);
    });

    expect(missing).toStrictEqual([]);
  });

  it("puts an item's own file first and the files it shares after", () => {
    const { files, imports, shared } = installation("accordion");

    expect({
      imports,
      own: files.map(({ path }) => path),
      shared: shared.some(({ path }) => path === "lib/erbium-utils.ts"),
    }).toStrictEqual({
      imports: ["@/components/ui/accordion"],
      own: ["components/ui/accordion.tsx"],
      shared: true,
    });
  });
});

describe("shared source", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads a file once, with a stable promise to render from", async () => {
    const content = 'import { cn } from "@/registry/erbium/lib/erbium-utils";';

    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ files: [{ content }] }));

    vi.stubGlobal("fetch", request);
    const source = registrySource("shared");

    expect(registrySource("shared")).toBe(source);
    await expect(source).resolves.toBe(
      'import { cn } from "@/lib/erbium-utils";'
    );
    expect(request).toHaveBeenCalledOnce();
  });

  it("tries again after a failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response(null, { status: 503 }))
    );

    const failed = registrySource("offline");

    await expect(failed).resolves.toBeNull();
    expect(registrySource("offline")).not.toBe(failed);
  });
});
