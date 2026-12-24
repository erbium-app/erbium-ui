import { readFile, stat } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vite-plus/test";

import manifestJson from "#package.json" with { type: "json" };

const root = path.dirname(import.meta.dirname);

const fontFiles = [
  "CalSansVF.woff2",
  "CalSansVF-Italic.woff2",
  "PaperMonoVF.woff2",
  "Vazirmatn-Arabic-VF.woff2",
];

const licenseFiles = ["OFL.txt", "PaperMono-OFL.txt", "Vazirmatn-OFL.txt"];

interface Manifest {
  files?: string[];
  exports?: Record<string, string | Record<string, string>>;
}

const manifest: Manifest = manifestJson;

const sizeOf = async (file: string) => {
  const info = await stat(path.join(root, file));

  return info.size;
};

describe("@erbium-ui/fonts", () => {
  it("ships every font binary and license", async () => {
    const sizes = await Promise.all(
      [...fontFiles, ...licenseFiles].map(async (file) => await sizeOf(file))
    );

    expect(sizes.every((size) => size > 0)).toBeTruthy();
  });

  it("exports the stylesheet, each font, and package.json", () => {
    const expected = {
      "./CalSansVF-Italic.woff2": "./CalSansVF-Italic.woff2",
      "./CalSansVF.woff2": "./CalSansVF.woff2",
      "./PaperMonoVF.woff2": "./PaperMonoVF.woff2",
      "./Vazirmatn-Arabic-VF.woff2": "./Vazirmatn-Arabic-VF.woff2",
      "./fonts.css": "./fonts.css",
      "./package.json": "./package.json",
    };

    expect(manifest.exports).toMatchObject(expected);

    for (const file of ["fonts.css", "*.woff2", ...licenseFiles]) {
      expect(manifest.files).toContain(file);
    }
  });

  it("references only local font files and blocks fallback swaps", async () => {
    const css = await readFile(path.join(root, "fonts.css"), "utf-8");

    const urls = [...css.matchAll(/url\("(?<url>[^"]+)"\)/gu)].map(
      (match) => match.groups?.url ?? ""
    );

    expect(urls).toHaveLength(fontFiles.length);
    expect(urls.every((url) => url.startsWith("./"))).toBeTruthy();
    expect(urls.map((url) => url.slice(2)).toSorted()).toStrictEqual(
      fontFiles.toSorted()
    );
    expect(css).not.toMatch(/https?:\/\//u);
    expect(css.match(/font-display: block;/gu)).toHaveLength(fontFiles.length);
  });
});
