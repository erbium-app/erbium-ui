// @ts-nocheck -- it reads the examples from disk, and the types of Node and React Native cannot be loaded together.
import { readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it, jest } from "@jest/globals";
import { screen } from "@testing-library/react-native";
import * as React from "react";

import { changeTheme, renderApp } from "#test/render";

const examples = path.resolve(__dirname, "../../../apps/native/src/examples");

const files = readdirSync(examples, { recursive: true, encoding: "utf-8" })
  .filter((file) => file.endsWith(".tsx"))
  .toSorted();

const components = readdirSync(path.join(__dirname, "../src/components"))
  .filter((file) => file.endsWith(".tsx") && !file.includes(".test."))
  .map((file) => path.basename(file, ".tsx"));

/* Parts of other components, with nothing to show alone. */
const internal = new Set([
  "box",
  "joined",
  "pulse",
  "reveal",
  "rotating-chevron",
  "scroll-list",
  "text-scope",
]);

describe("Examples", () => {
  it("cover every component", () => {
    const shown = new Set(files.map((file) => path.dirname(file)));

    expect(
      components.filter((name) => !shown.has(name) && !internal.has(name))
    ).toEqual([]);
  });

  it.each(files)("%s renders in light and dark", async (file) => {
    const { default: Example } = jest.requireActual(path.join(examples, file));

    await renderApp(<Example />);
    expect(screen.toJSON()).not.toBeNull();

    await changeTheme("dark");
    expect(screen.toJSON()).not.toBeNull();
    await changeTheme("light");
  });
});
