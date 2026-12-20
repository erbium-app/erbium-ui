import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

import * as Schema from "effect/Schema";
import { describe, expect, it } from "vite-plus/test";

const registryFile = Schema.Struct({
  content: Schema.optionalKey(Schema.String),
  path: Schema.String,
  target: Schema.String,
  type: Schema.String,
});

const registryItem = Schema.Struct({
  dependencies: Schema.optionalKey(Schema.Array(Schema.String)),
  files: Schema.Array(registryFile),
  name: Schema.String,
});

const decodeItem = Schema.decodeUnknownSync(registryItem);

const registryRoot = path.resolve(import.meta.dirname, "../public/r");

const parseItem = async (file: string) => {
  const text = await readFile(path.join(registryRoot, file), "utf-8");
  const value: unknown = JSON.parse(text);

  return decodeItem(value);
};

describe("public styles registry", () => {
  it("depends on @erbium-ui/fonts and ships self-hosted font CSS with licenses", async () => {
    const styles = await parseItem("styles.json");

    const fontsDependency = styles.dependencies?.find((dependency) =>
      dependency.startsWith("@erbium-ui/fonts@")
    );

    const fonts = styles.files.find(
      (file) => file.path === "src/styles/fonts.css"
    );

    expect(fontsDependency).toMatch(/^@erbium-ui\/fonts@\^/u);
    expect(fonts?.content).toContain('@import "@erbium-ui/fonts/fonts.css";');
    expect(fonts?.content).not.toMatch(/https?:\/\//u);
    expect(
      styles.files
        .filter((file) => file.path.startsWith("src/assets/fonts/"))
        .map((file) => file.path)
        .toSorted()
    ).toStrictEqual([
      "src/assets/fonts/OFL.txt",
      "src/assets/fonts/PaperMono-OFL.txt",
      "src/assets/fonts/Vazirmatn-OFL.txt",
    ]);
  });

  it("never points any public registry item at Erbium-hosted font files", async () => {
    const files = await readdir(registryRoot);

    const items = await Promise.all(
      files
        .filter((file) => file.endsWith(".json") && file !== "registry.json")
        .map(async (file) => await parseItem(file))
    );

    const hostedFontUrl =
      /https?:\/\/(?:ui\.erbium\.app\/fonts|[^"')\s]+\.(?:woff2?|ttf|otf))/u;

    const offenders = items.flatMap((item) =>
      item.files.flatMap((file) =>
        hostedFontUrl.test(file.content ?? "")
          ? [`${item.name}:${file.path}`]
          : []
      )
    );

    expect(offenders).toStrictEqual([]);
  });
});
