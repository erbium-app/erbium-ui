// @ts-nocheck -- it reads the examples from disk, and the types of Node and React Native cannot be loaded together.
import { readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";
import * as React from "react";

import { changeTheme, renderApp, wait } from "#test/render";

const app = path.resolve(__dirname, "../../../apps/native/src");
const examples = path.join(app, "examples");
const showcases = path.join(app, "showcases");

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
  "markdown",
  "picker-drawer",
  "pulse",
  "reveal",
  "rotating-chevron",
  "scroll-list",
  "sliding-pill",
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

describe("Showcases", () => {
  it.each(readdirSync(showcases))("%s renders", async (file) => {
    const { default: Showcase } = jest.requireActual(
      path.join(showcases, file)
    );

    await renderApp(<Showcase />);
    expect(screen.toJSON()).not.toBeNull();
  });

  it("answers a message", async () => {
    const { default: Conversation } = jest.requireActual(
      path.join(showcases, "conversation.tsx")
    );

    await renderApp(<Conversation />);
    await fireEvent.changeText(screen.getByLabelText("Message"), "Thanks");
    await fireEvent.press(screen.getByRole("button", { name: "Send" }));

    expect(screen.getByText("Thanks")).toBeTruthy();
    expect(screen.getByText("Working")).toBeTruthy();

    await wait(600);
    expect(screen.getByText("Let")).toBeTruthy();
    await screen.findByText("Let me look that up for you.");
    expect(screen.getByText("Let me look that up for you.")).toBeTruthy();
    expect(screen.queryByText("Working")).toBeNull();
  });
});
