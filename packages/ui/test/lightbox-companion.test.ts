import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vite-plus/test";

const stylesheet = readFileSync(
  path.join(import.meta.dirname, "..", "src", "styles", "lightbox.css"),
  "utf-8"
);

// Ramka's own name for the image it morphs.
const imageName = "lightbox-morph";

describe("lightbox companion styles", () => {
  it("never reuse the image's view transition name", () => {
    // A name held by two elements makes the browser skip the whole transition.
    const names = [
      ...stylesheet.matchAll(/::view-transition-[a-z]+\((?<name>[^)]+)\)/gu),
    ].map((match) => match.groups?.name);

    const declared = [
      ...stylesheet.matchAll(
        /view-transition-name:\s*var\([^,]+,\s*(?<name>[\w-]+)\)/gu
      ),
    ].map((match) => match.groups?.name);

    expect(declared).toStrictEqual(["lightbox-companion"]);
    expect(names.length).toBeGreaterThan(0);
    expect(names).not.toContain(imageName);
    expect(new Set(names)).toStrictEqual(new Set(declared));
  });
});
