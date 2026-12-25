import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { iconNames } from "@erbium-ui/icons";
import { withErbiumIcons } from "@erbium-ui/icons/metro";
import type { MetroConfig } from "@erbium-ui/icons/metro";
import { nativeIcons } from "@erbium-ui/icons/native";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";

import { toNativeIcon } from "#native-nodes";

const svg = (content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${content}</svg>`;

interface Context {
  resolveRequest?: () => string;
}

type Resolve = (
  context: Context,
  name: string,
  platform: string
) => string | { filePath: string; type: string };

/** How Metro would resolve an import on iOS. */
const resolve = (config: MetroConfig, name: string, context: Context = {}) => {
  // SAFETY: `withErbiumIcons` always sets this function; Metro's types are not a dependency.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const { resolveRequest } = config.resolver as { resolveRequest: Resolve };

  return resolveRequest(context, name, "ios");
};

/** An app with these SVG files in its icon folder. */
const app = async (files: Record<string, string> = {}) => {
  const projectRoot = await mkdtemp(path.join(tmpdir(), "erbium-metro-"));
  onTestFinished(async () => {
    await rm(projectRoot, { force: true, recursive: true });
  });

  await Promise.all(
    Object.entries(files).map(async ([file, source]) => {
      const target = path.join(projectRoot, "src/icons", file);

      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, source);
    })
  );

  return projectRoot;
};

describe("native icons", () => {
  it("has every icon of the web sprite, with something to draw", () => {
    expect(Object.keys(nativeIcons).toSorted()).toStrictEqual(
      [...iconNames].toSorted()
    );

    const empty = Object.entries(nativeIcons).filter(
      ([, { children, viewBox }]) =>
        children.length === 0 || viewBox.split(" ").length !== 4
    );

    expect(empty).toStrictEqual([]);
  });

  it("turns a symbol into nodes with the props react-native-svg takes", () => {
    const symbol = `<symbol id="erbium-icon-a" viewBox="0 0 16 16" fill="none"><g clip-path="url(#b)"><path d="M1 1h2" stroke-linecap="round" style="stroke-width: var(--icon-stroke, 1.5)"/></g></symbol>`;

    expect(toNativeIcon("a", symbol)).toStrictEqual({
      children: [
        [
          "g",
          { clipPath: "url(#b)" },
          [
            [
              "path",
              { d: "M1 1h2", strokeLinecap: "round", strokeWidth: "1.5" },
              [],
            ],
          ],
        ],
      ],
      props: { fill: "none" },
      viewBox: "0 0 16 16",
    });
  });

  it("refuses what React Native cannot draw", () => {
    expect(() =>
      toNativeIcon("a", `<symbol><foreignObject/></symbol>`)
    ).toThrow(/The icon a uses <foreignObject>/u);
    expect(() => toNativeIcon("a", `<symbol><g></symbol>`)).toThrow(
      /not well formed/u
    );
  });
});

describe(withErbiumIcons, () => {
  it("serves and types the app's own icons", async () => {
    const projectRoot = await app({
      "ui/rocket.svg": svg(`<path d="M1 1h2" stroke="#000"/>`),
    });

    const fallback = vi.fn<() => string>(() => "theirs");

    const config = withErbiumIcons({
      projectRoot,
      resolver: { resolveRequest: fallback },
    });

    const generated = path.join(projectRoot, "src/icons.gen.js");

    expect(resolve(config, "@erbium-ui/icons/own")).toStrictEqual({
      filePath: generated,
      type: "sourceFile",
    });
    expect(resolve(config, "react")).toBe("theirs");
    await expect(readFile(generated, "utf-8")).resolves.toMatch(
      /"rocket":.*"stroke":"currentColor"/u
    );
    await expect(
      readFile(path.join(projectRoot, "src/icons.gen.d.ts"), "utf-8")
    ).resolves.toContain(`"rocket": true;`);
  });

  it("leaves an app without icons of its own alone", async () => {
    const projectRoot = await app();
    const resolveRequest = vi.fn<() => string>(() => "metro");
    const config = withErbiumIcons({ projectRoot });

    expect(resolve(config, "@erbium-ui/icons/own", { resolveRequest })).toBe(
      "metro"
    );
    await expect(
      readFile(path.join(projectRoot, "src/icons.gen.js"), "utf-8")
    ).rejects.toThrow(/ENOENT/u);
  });
});
