// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vite-plus/test";

const source = path.join(path.dirname(import.meta.dirname), "src");

/* Hermes 0.88 lacks these, and tests that run in Node would not notice. */
const missing = /\.(?:toSorted|toReversed|with)\(/u;

describe("shared logic", () => {
  it("calls nothing that React Native's engine lacks", () => {
    const files = readdirSync(source, { encoding: "utf-8", recursive: true });

    expect(
      files.filter(
        (file) =>
          file.endsWith(".ts") &&
          !file.includes(".test.") &&
          missing.test(readFileSync(path.join(source, file), "utf-8"))
      )
    ).toStrictEqual([]);
  });
});
