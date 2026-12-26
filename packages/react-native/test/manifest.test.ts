import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "@jest/globals";

import { entries } from "#entries.json";
import manifest from "#package.json";

const root = path.dirname(__dirname);

const subpaths = [
  ...entries.map((entry) => `./${entry}`),
  "./package.json",
].toSorted();

const sourceFiles = readdirSync(path.join(root, "src"), {
  encoding: "utf-8",
  recursive: true,
}).filter((file) => /\.tsx?$/u.test(file) && !file.includes(".test."));

const read = (file: string) =>
  readFileSync(path.join(root, "src", file), "utf-8");

describe("package manifest", () => {
  it("lists every primitive as an entry", () => {
    const folders = readdirSync(path.join(root, "src"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name !== "internal")
      .map(({ name }) => name);

    expect(folders.toSorted()).toEqual(entries.toSorted());
  });

  it("exports every entry from source and publishes it from dist", () => {
    const source: Record<string, string> = manifest.exports;
    const published: Record<string, unknown> = manifest.publishConfig.exports;

    expect(Object.keys(source).toSorted()).toEqual(subpaths);
    expect(Object.keys(published).toSorted()).toEqual(subpaths);

    for (const entry of entries) {
      expect(existsSync(path.join(root, source[`./${entry}`] ?? ""))).toBe(
        true
      );
      expect(published[`./${entry}`]).toEqual({
        default: `./dist/${entry}/index.js`,
        types: `./dist/${entry}/index.d.ts`,
      });
    }
  });

  it("depends on nothing but React, React Native and what the shared logic imports", () => {
    const packages = sourceFiles.flatMap((file) =>
      [...read(file).matchAll(/from "(?<name>[^#.][^"]*)"/gu)].map(
        (match) => match.groups?.name
      )
    );

    const names = packages.filter(
      (name) => name?.startsWith("@erbium/core/") !== true
    );

    expect([...new Set(names)].toSorted()).toEqual(["react", "react-native"]);
    // The build bundles the shared logic, but not the package that encodes its QR codes. The
    // OpenCode contracts are type-only: its client types are erased at build time and ship no code.
    expect(Object.keys(manifest.dependencies)).toEqual([
      "@opencode/client",
      "uqr",
    ]);
  });

  it("names the licence of every file that adapts another project", () => {
    const notice = readFileSync(path.join(root, "NOTICE.md"), "utf-8");

    const adapted = sourceFiles.filter((file) =>
      read(file).includes("NOTICE.md")
    );

    expect(adapted.length).toBeGreaterThan(0);

    for (const file of adapted) {
      expect(notice).toContain(`src/${file}`);
      expect(read(file)).toContain("Changed:");
    }
  });
});
