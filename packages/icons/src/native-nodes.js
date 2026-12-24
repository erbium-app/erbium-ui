/*
 * React Native has no sprite, so an icon travels as data: `[tag, attributes, children]` nodes that
 * `react-native-svg` draws. This reads them from the same symbols the web sprite is made of.
 */

/** @typedef {import("./native.d.ts").IconNode} IconNode */
/** @typedef {import("./native.d.ts").NativeIcon} NativeIcon */

const tokenPattern =
  /<(?<close>\/)?(?<tag>[a-zA-Z]+)(?<attributes>[^>]*?)(?<empty>\/)?>/gu;

const attributePattern = /(?<name>[\w:-]+)="(?<value>[^"]*)"/gu;

const strokeWidthPattern =
  /stroke-width:\s*(?:var\([^,]+,\s*)?(?<width>[\d.]+)/u;

/** @param {string} name - An SVG attribute. */
const toPropName = (name) =>
  name.replaceAll(/[:-](?<letter>[a-z])/gu, (_match, letter) =>
    String(letter).toUpperCase()
  );

/**
 * @param {string} source - The attributes of one element.
 * @returns {Record<string, string>} The props of its `react-native-svg` component.
 */
const readAttributes = (source) => {
  /** @type {Record<string, string>} */
  const props = {};

  for (const match of source.matchAll(attributePattern)) {
    const { name = "", value = "" } = match.groups ?? {};

    if (name === "style") {
      const width = strokeWidthPattern.exec(value)?.groups?.width;

      if (width === undefined) {
        throw new Error(`Unsupported style on an icon: ${value}`);
      }

      props.strokeWidth = width;
    } else if (name !== "class" && !name.startsWith("xmlns")) {
      props[toPropName(name)] = value;
    }
  }

  return props;
};

const supportedTags = new Set([
  "circle",
  "clipPath",
  "defs",
  "ellipse",
  "g",
  "line",
  "linearGradient",
  "mask",
  "path",
  "polygon",
  "polyline",
  "radialGradient",
  "rect",
  "stop",
]);

/**
 * @param {string} name - The icon, for errors.
 * @param {string} symbol - Its symbol markup.
 * @returns {NativeIcon} The icon as nodes.
 */
export const toNativeIcon = (name, symbol) => {
  /** @type {{ attributes: Record<string, string>, children: IconNode[] }[]} */
  const stack = [{ attributes: {}, children: [] }];

  for (const match of symbol.matchAll(tokenPattern)) {
    const { attributes = "", close, empty, tag = "" } = match.groups ?? {};

    if (tag !== "symbol" && !supportedTags.has(tag)) {
      throw new Error(
        `The icon ${name} uses <${tag}>, which React Native cannot draw.`
      );
    }

    if (close !== undefined) {
      stack.pop();
      continue;
    }

    const props = readAttributes(attributes);

    /** @type {IconNode[]} */
    const children = [];
    stack.at(-1)?.children.push([tag, props, children]);

    if (empty === undefined) {
      stack.push({ attributes: props, children });
    }
  }

  const root = stack[0]?.children[0];

  if (root === undefined || stack.length !== 1) {
    throw new Error(`The icon ${name} is not well formed.`);
  }

  const [, { id: _id, viewBox = "0 0 24 24", ...props }, children] = root;

  return { children, props, viewBox };
};
