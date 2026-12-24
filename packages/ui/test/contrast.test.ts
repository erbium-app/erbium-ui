import { readFile } from "node:fs/promises";
import path from "node:path";

import dark from "@pierre/highlights/themes/vitesse-dark";
import light from "@pierre/highlights/themes/vitesse-light";
import Color from "colorjs.io";
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vite-plus/test";

/** WCAG 2.2 AA, for text below 24px. */
const minimum = 4.5;

const css = await Promise.all(
  ["theme.css", "surfaces.css"].map(
    async (file) =>
      await readFile(
        path.join(import.meta.dirname, "../src/styles", file),
        "utf-8"
      )
  )
);

/** The tokens a scheme declares. Dark falls back to the light ones, as in the browser. */
const tokensFor = (selectors: readonly string[]) => {
  const tokens = new Map<string, string>();

  for (const selector of selectors) {
    for (const source of css) {
      const start = source.indexOf(`${selector} {`);
      const block = source.slice(start, source.indexOf("\n}", start));

      for (const { groups } of block.matchAll(
        /^ {2}(?<name>--[\w-]+):(?<value>[^;]+);/gmu
      )) {
        if (groups) {
          tokens.set(groups.name, groups.value.trim());
        }
      }
    }
  }

  return tokens;
};

const decodeSyntax = Schema.decodeUnknownSync(
  Schema.Record(
    Schema.String,
    Schema.Struct({ color: Schema.optionalKey(Schema.String) })
  )
);

const schemes = {
  dark: {
    syntax: decodeSyntax(dark.style.syntax),
    tokens: tokensFor([":root", ".dark"]),
  },
  light: {
    syntax: decodeSyntax(light.style.syntax),
    tokens: tokensFor([":root"]),
  },
};

/** The solid colour that a translucent one gives over another. */
const paint = (top: Color, below: Color) => {
  const solid = top.clone();
  solid.alpha = 1;

  return below.mix(solid, top.alpha, { space: "srgb" });
};

const failures = (text: Record<string, Color>, faces: Record<string, Color>) =>
  Object.entries(faces).flatMap(([face, background]) =>
    Object.entries(text).flatMap(([name, foreground]) => {
      const ratio = paint(foreground, background).contrastWCAG21(background);

      return ratio < minimum ? [`${name} on ${face}: ${ratio.toFixed(2)}`] : [];
    })
  );

describe.each(["light", "dark"] as const)("%s text contrast", (scheme) => {
  const { syntax, tokens } = schemes[scheme];

  const value = (name: string) => {
    const found = tokens.get(name);

    if (found === undefined) {
      throw new Error(`No ${name} in the ${scheme} theme`);
    }

    return found;
  };

  const color = (name: string) => new Color(value(name));

  it("keeps muted text readable on every resting and hovered surface", () => {
    const faces = Object.fromEntries(
      [
        "--surface-canvas",
        "--surface-panel",
        "--surface-overlay",
        "--muted",
      ].flatMap((face) => [
        [face, color(face)],
        [`${face} hovered`, paint(color("--accent"), color(face))],
      ])
    );

    expect(
      failures({ "muted text": color("--muted-foreground") }, faces)
    ).toStrictEqual([]);
  });

  /** The syntax colours as `text-syntax` and `diffThemeCSS` draw them. */
  const syntaxColors = (inset = 0) => {
    const least = Number(value("--syntax-lightness-min")) + inset;
    const most = Number(value("--syntax-lightness-max")) - inset;

    return Object.fromEntries(
      Object.entries(syntax).flatMap(([name, style]) => {
        if (style.color === undefined) {
          return [];
        }

        const [lightness, chroma, hue] = new Color(style.color).to(
          "oklch"
        ).coords;

        const readable = Math.min(Math.max(lightness ?? 0, least), most);

        return [[name, new Color("oklch", [readable, chroma, hue])]];
      })
    );
  };

  const panel = color("--surface-panel");

  it("keeps code readable on its panel and highlighted lines", () => {
    expect(
      failures(syntaxColors(), {
        "highlighted line": paint(color("--code-highlight"), panel),
        panel,
      })
    ).toStrictEqual([]);
  });

  // The strengths that `diffThemeCSS` mixes into the panel.
  const tints = {
    dark: { line: 0.14, word: 0.34 },
    light: { line: 0.08, word: 0.22 },
  }[scheme];

  const tinted = (strength: number) =>
    Object.fromEntries(
      ["--success", "--error"].map((name) => [
        `${name} at ${strength}`,
        panel.mix(color(name), strength, { space: "oklab" }),
      ])
    );

  it("keeps code readable on changed lines and words of a diff", () => {
    expect([
      ...failures(syntaxColors(), tinted(tints.line)),
      ...failures(syntaxColors(0.04), tinted(tints.word)),
    ]).toStrictEqual([]);
  });
});
