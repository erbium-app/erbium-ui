import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

/** What the id of every symbol starts with, so a sprite in the page cannot clash with its ids. */
export const symbolPrefix = "erbium-icon-";

/** The folder whose icons are part of the interface, so they take the color of the text. */
const interfaceFolder = "ui";

const namePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/**
 * Orders names by code unit, independent of the host locale.
 * @param {string} left - The first name.
 * @param {string} right - The second name.
 * @returns {number} A negative, zero, or positive sort order.
 */
const compareNames = (left, right) => {
  if (left === right) {
    return 0;
  }

  return left < right ? -1 : 1;
};

/**
 * @param {string} name - A file name that is not kebab case, such as `RocketLaunch_01`.
 * @returns {string} The name it should have.
 */
const toKebabCase = (name) =>
  name
    .replaceAll(/(?<=[a-z0-9])(?=[A-Z])/gu, "-")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-|-$/gu, "");

/**
 * @param {Record<string, string>} attributes - The attributes of an `<svg>` element.
 * @returns {string | undefined} Its viewBox, or one made from its size. `undefined` without either.
 */
const viewBoxOf = ({ height = "", viewBox, width = "" }) => {
  const lengths = [width, height].map((length) => length.replace(/px$/u, ""));

  // A missing length would read as zero, which is no size either.
  const box = viewBox ?? `0 0 ${lengths.join(" ")}`;

  const numbers = box
    .trim()
    .split(/[\s,]+/u)
    .map(Number);

  const valid =
    numbers.length === 4 &&
    numbers.every((number) => Number.isFinite(number)) &&
    numbers.slice(2).every((size) => size > 0);

  return valid ? box : undefined;
};

/** Paint of these elements decides what shows, not its color. */
const maskElements = new Set(["clipPath", "mask"]);

/** A color in an attribute or a style. `none` and its like are not one. */
const uncolored = new Set(["inherit", "none", "transparent"]);
const paintProperties = ["fill", "stroke"];

/**
 * Moves the paint in an element's style to its attributes, so there is one place to read.
 * @param {Record<string, string>} attributes - The element's attributes.
 */
const readStylePaint = (attributes) => {
  /** @type {string[]} */
  const rest = [];

  for (const declaration of attributes.style?.split(";") ?? []) {
    const [property = "", value = ""] = declaration
      .split(":", 2)
      .map((part) => part.trim());

    if (paintProperties.includes(property)) {
      attributes[property] = value;
    } else if (property !== "") {
      rest.push(`${property}: ${value}`);
    }
  }

  if (rest.length > 0) {
    attributes.style = rest.join("; ");
  } else {
    delete attributes.style;
  }
};

/**
 * @param {string} color - A color as written.
 * @returns {string} One spelling for the common ways to write it.
 */
const canonicalColor = (color) => {
  const lower = color.trim().toLowerCase();

  return lower === "black"
    ? "#000000"
    : lower.replace(/^#(?<r>.)(?<g>.)(?<b>.)$/u, "#$<r>$<r>$<g>$<g>$<b>$<b>");
};

/**
 * @param {import("svgo").XastElement} root - The root element.
 * @returns {import("svgo").XastElement[]} It and every element that is drawn inside it.
 */
const drawnElements = (root) => [
  root,
  ...root.children.flatMap((child) =>
    child.type === "element" && !maskElements.has(child.name)
      ? drawnElements(child)
      : []
  ),
];

/**
 * @param {import("svgo").XastElement[]} elements - The drawn elements of an icon.
 * @returns {Set<string>} The colors they are painted in.
 */
const colorsOf = (elements) =>
  new Set(
    elements.flatMap(({ attributes }) =>
      paintProperties.flatMap((property) => {
        const color = canonicalColor(attributes[property] ?? "none");

        return uncolored.has(color) ? [] : [color];
      })
    )
  );

/**
 * Makes one stroke width on a 24px grid the default of `--icon-stroke-width`.
 * @param {import("svgo").XastElement} root - The root element.
 * @param {import("svgo").XastElement[]} elements - The drawn elements of the icon.
 */
const followStrokeWidth = (root, elements) => {
  const widths = new Set(
    elements.flatMap(({ attributes }) => attributes["stroke-width"] ?? [])
  );

  const [width = ""] = widths;

  if (
    widths.size !== 1 ||
    !Number.isFinite(Number(width)) ||
    !/\s24\s+24$/u.test(root.attributes.viewBox ?? "")
  ) {
    return;
  }

  for (const { attributes } of elements) {
    if (attributes["stroke-width"] !== undefined) {
      delete attributes["stroke-width"];

      const own = attributes.style === undefined ? "" : `; ${attributes.style}`;

      attributes.style = `stroke-width: var(--icon-stroke-width, ${width})${own}`;
    }
  }
};

/**
 * Makes an interface icon follow the text around it. Artwork in one color takes the text's color.
 * Artwork in several colors stays as drawn.
 * @param {import("svgo").XastElement} root - The root element, which has its viewBox.
 */
const followText = (root) => {
  const elements = drawnElements(root);

  for (const { attributes } of elements) {
    readStylePaint(attributes);
  }

  const colors = colorsOf(elements);
  const [color = "currentcolor"] = colors;

  // A gradient or a variable is a deliberate color, as is a second one.
  if (colors.size > 1 || /^(?:url|var)\(/u.test(color)) {
    return;
  }

  for (const { attributes } of elements) {
    // Some sets write their own `color`, which would replace the text's.
    delete attributes.color;

    for (const property of paintProperties) {
      const paint = attributes[property];

      if (paint !== undefined && !uncolored.has(canonicalColor(paint))) {
        attributes[property] = "currentColor";
      }
    }
  }

  // Shapes without a fill are black, which disappears on a dark page.
  root.attributes.fill ??= "currentColor";
  followStrokeWidth(root, elements);
};

/** @type {import("svgo").PluginConfig} */
const inlineStyles = {
  name: "inlineStyles",
  params: { onlyMatchedOnce: false },
};

/**
 * Turns an SVG document into a sprite symbol. Ids get a prefix, as every icon shares one document.
 * @param {string} file - The path, for errors.
 * @param {string} source - The SVG document.
 * @param {string} id - The symbol id.
 * @param {boolean} isInterface - Whether the icon takes the color of the text.
 * @returns {Promise<string>} The symbol's markup.
 */
const toSymbol = async (file, source, id, isInterface) => {
  // Loaded here, so an app that adds no icons never loads it.
  const { optimize } = await import("svgo");
  const hasStylesheet = source.includes("<style");

  return optimize(source, {
    path: file,
    plugins: [
      "removeDoctype",
      "removeXMLProcInst",
      "removeComments",
      "cleanupAttrs",
      ...(hasStylesheet && isInterface ? [inlineStyles] : []),
      {
        name: "prefixIds",
        // A stylesheet inside one icon would otherwise paint the classes of the others.
        params: { prefix: id, prefixClassNames: hasStylesheet },
      },
      {
        fn: (document) => {
          const root = document.children.find(
            (child) => child.type === "element"
          );

          if (root?.name !== "svg") {
            throw new Error(`Expected an <svg> element: ${file}`);
          }

          const viewBox = viewBoxOf(root.attributes);

          if (viewBox === undefined) {
            throw new Error(`Expected a viewBox on the <svg> element: ${file}`);
          }

          root.name = "symbol";
          root.attributes.id = id;
          root.attributes.viewBox = viewBox;
          delete root.attributes.xmlns;
          delete root.attributes.width;
          delete root.attributes.height;

          if (isInterface) {
            followText(root);
          }

          return {};
        },
        name: "icon-symbol",
      },
    ],
  }).data;
};

/**
 * Reads every SVG below a directory. An icon is named after its file. Those in the `ui` folder
 * follow the text around them, and the rest stay as drawn.
 * @param {string} directory - The directory to walk.
 * @returns {Promise<Record<string, string>>} Symbol markup by icon name, in name order.
 */
export const readIcons = async (directory) => {
  const entries = await readdir(directory, {
    recursive: true,
    withFileTypes: true,
  });

  /** @type {Map<string, string>} */
  const files = new Map();

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".svg")) {
      continue;
    }

    const file = path.join(entry.parentPath, entry.name);
    const name = path.basename(file, ".svg");
    const other = files.get(name);

    if (!namePattern.test(name)) {
      throw new Error(
        `Icon names are lowercase words joined by hyphens. Rename ${file} to ${toKebabCase(name)}.svg`
      );
    }

    if (other !== undefined) {
      throw new Error(`Two icons are named ${name}: ${other} and ${file}`);
    }

    files.set(name, file);
  }

  const symbols = await Promise.all(
    [...files]
      .toSorted(([left], [right]) => compareNames(left, right))
      .map(async ([name, file]) => {
        const source = await readFile(file, "utf-8");

        const [folder] = path.relative(directory, file).split(path.sep);

        const symbol = await toSymbol(
          file,
          source,
          `${symbolPrefix}${name}`,
          folder === interfaceFolder
        );

        /** @type {[string, string]} */
        return [name, symbol];
      })
  );

  return Object.fromEntries(symbols);
};

/**
 * @param {Readonly<Record<string, string>>} symbols - Symbol markup by icon name.
 * @returns {string} One SVG document that holds them.
 */
export const toSprite = (symbols) =>
  `<svg xmlns="http://www.w3.org/2000/svg">\n${Object.values(symbols).join("\n")}\n</svg>\n`;

/**
 * @param {string} file - A file path.
 * @returns {Promise<string | null>} The contents, or `null` for a missing file.
 */
export const readIfPresent = async (file) => {
  try {
    return await readFile(file, "utf-8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return null;
    }

    throw error;
  }
};
