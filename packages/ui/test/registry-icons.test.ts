import { readFile } from "node:fs/promises";
import path from "node:path";

import { iconNames } from "@erbium-ui/icons";
import iconsPackage from "@erbium-ui/icons/package.json" with { type: "json" };
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vite-plus/test";

const decodeRegistry = Schema.decodeUnknownSync(
  Schema.fromJsonString(
    Schema.Struct({
      items: Schema.Array(
        Schema.Struct({
          dependencies: Schema.optionalKey(Schema.Array(Schema.String)),
          files: Schema.Array(
            Schema.Struct({ content: Schema.String, path: Schema.String })
          ),
          name: Schema.String,
        })
      ),
    })
  )
);

const { items } = decodeRegistry(
  await readFile(
    path.resolve(import.meta.dirname, "../public/r/registry.json"),
    "utf-8"
  )
);

const iconTag = /<Icon\b[^>]*?\bname="(?<name>[^"]+)"/gu;

describe("icons in the public registry", () => {
  it("asks for the version of @erbium-ui/icons the items were built with", () => {
    const users = items.filter(({ files }) =>
      files.some(({ content }) => content.includes('from "@erbium-ui/icons'))
    );

    expect(users.length).toBeGreaterThan(0);

    const icons = `@erbium-ui/icons@^${iconsPackage.version}`;

    const stale = users.flatMap(({ dependencies = [], name }) =>
      dependencies.includes(icons) ? [] : [name]
    );

    expect(stale).toStrictEqual([]);
  });

  it("draws only icons the package has", () => {
    const names = new Set<string>(iconNames);

    const unknown = items.flatMap(({ files, name }) =>
      // The notes in the icon folders name examples.
      files.flatMap(({ content, path: file }) =>
        file.endsWith(".md")
          ? []
          : [...content.matchAll(iconTag)].flatMap(({ groups }) =>
              names.has(groups?.name ?? "") ? [] : [`${name}: ${groups?.name}`]
            )
      )
    );

    expect(unknown).toStrictEqual([]);
  });

  it("brings the folders for an app's own icons", () => {
    const icon = items.find(({ name }) => name === "icon");

    expect(icon?.files.map(({ path: file }) => file)).toStrictEqual([
      "src/components/icon.tsx",
      "src/icons/brands/README.md",
      "src/icons/ui/README.md",
    ]);
  });

  it("depends only on packages npm can serve", () => {
    const internal = items.flatMap(({ dependencies = [], name }) =>
      dependencies
        .filter((dependency) => dependency.startsWith("@erbium/"))
        .map((dependency) => `${name}: ${dependency}`)
    );

    expect(internal).toStrictEqual([]);
  });
});
