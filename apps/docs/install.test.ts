import {
  installPath,
  installedImport,
  withInstalledImports,
} from "@erbium/showcase/docs/install";
import { showcaseUsageSource } from "@erbium/showcase/docs/metadata";
import { describe, expect, it } from "vite-plus/test";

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
