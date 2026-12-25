import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vite-plus/test";

const directory = path.join(path.dirname(import.meta.dirname), "native");

/** Reads one table of a TrueType file. */
const tableOf = (font: Buffer, tag: string) => {
  const count = font.readUInt16BE(4);

  for (let index = 0; index < count; index += 1) {
    const record = 12 + index * 16;

    if (font.toString("latin1", record, record + 4) === tag) {
      const start = font.readUInt32BE(record + 8);

      return font.subarray(start, start + font.readUInt32BE(record + 12));
    }
  }

  throw new Error(`The font has no ${tag} table.`);
};

/** The PostScript name, by which iOS finds a font. */
const postScriptName = (font: Buffer) => {
  const table = tableOf(font, "name");
  const count = table.readUInt16BE(2);
  const strings = table.readUInt16BE(4);

  for (let index = 0; index < count; index += 1) {
    const record = 6 + index * 12;

    // Platform 3 is Windows, whose names are UTF-16. Name 6 is the PostScript name.
    if (
      table.readUInt16BE(record) === 3 &&
      table.readUInt16BE(record + 6) === 6
    ) {
      const start = strings + table.readUInt16BE(record + 10);

      const bytes = table.subarray(
        start,
        start + table.readUInt16BE(record + 8)
      );

      return Buffer.from(bytes).swap16().toString("utf16le");
    }
  }

  throw new Error("The font has no PostScript name.");
};

/** Whether a format 4 or 12 character map covers a character. */
const covers = (font: Buffer, character: number) => {
  const table = tableOf(font, "cmap");
  const count = table.readUInt16BE(2);

  return Array.from({ length: count }, (_, index) =>
    table.subarray(table.readUInt32BE(4 + index * 8 + 4))
  ).some((map) => {
    const format = map.readUInt16BE(0);

    if (format === 12) {
      return Array.from({ length: map.readUInt32BE(12) }, (_, index) => [
        map.readUInt32BE(16 + index * 12),
        map.readUInt32BE(20 + index * 12),
      ]).some(
        ([first = 0, last = 0]) => character >= first && character <= last
      );
    }

    if (format !== 4) {
      return false;
    }

    const segments = map.readUInt16BE(6) / 2;

    return Array.from({ length: segments }, (_, index) => [
      map.readUInt16BE(16 + (segments + index) * 2),
      map.readUInt16BE(14 + index * 2),
    ]).some(([first = 0, last = 0]) => character >= first && character <= last);
  });
};

const loadFonts = async () => {
  const files = await readdir(directory);

  return await Promise.all(
    files
      .filter((file) => file.endsWith(".ttf"))
      .map(async (file) => ({
        font: await readFile(path.join(directory, file)),
        name: path.basename(file, ".ttf"),
      }))
  );
};

describe("native fonts", () => {
  it("names each file as iOS and Android look it up", async () => {
    const fonts = await loadFonts();

    expect(fonts.map(({ font }) => postScriptName(font))).toStrictEqual(
      fonts.map(({ name }) => name)
    );
  });

  it("lists every file for expo-font under its own name", async () => {
    const [source, types, fonts] = await Promise.all([
      readFile(path.join(directory, "index.js"), "utf-8"),
      readFile(path.join(directory, "index.d.ts"), "utf-8"),
      loadFonts(),
    ]);

    for (const { name } of fonts) {
      expect(source).toContain(`"${name}": require("./${name}.ttf")`);
      expect(types).toContain(name);
    }

    expect(source.match(/require\("/gu)).toHaveLength(fonts.length);
  });

  it("has Latin and Persian letters in every sans weight", async () => {
    // React Native does not fall back to another font per script.
    const fonts = await loadFonts();
    const sans = fonts.filter(({ name }) => name.startsWith("ErbiumSans"));

    expect(sans).toHaveLength(4);

    for (const { font } of sans) {
      for (const character of "aZ9پگی۴") {
        expect(covers(font, character.codePointAt(0) ?? 0)).toBeTruthy();
      }
    }
  });
});
