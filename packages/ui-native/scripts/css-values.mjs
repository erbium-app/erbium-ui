import Color from "colorjs.io";

/** @typedef {Map<string, string>} Scope */

const comment = /\/\*[\s\S]*?\*\//gu;
const customProperty = /^(?<name>--[\w-]+)\s*:\s*(?<value>[\s\S]+)$/u;

/**
 * Splits text at a separator that sits outside parentheses and strings.
 * @param {string} text - The text to split.
 * @param {string} separator - A one-character separator.
 * @returns {string[]} The trimmed, non-empty parts.
 */
export const splitTopLevel = (text, separator) => {
  /** @type {string[]} */
  const parts = [];
  let depth = 0;
  let quote = "";
  let part = "";

  for (const character of text) {
    if (quote !== "") {
      quote = character === quote ? "" : quote;
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (character === "(") {
      depth += 1;
    } else if (character === ")") {
      depth -= 1;
    }

    const separates =
      separator === " " ? /\s/u.test(character) : character === separator;

    if (separates && depth === 0 && quote === "") {
      parts.push(part);
      part = "";
    } else {
      part += character;
    }
  }

  return [...parts, part].map((entry) => entry.trim()).filter(Boolean);
};

/**
 * Reads the custom properties that a stylesheet declares directly in blocks with one prelude,
 * such as `:root` or `@theme inline`. Blocks nested in other rules (media queries, layers) are
 * reported with the preludes around them, outermost first.
 * @param {string} source - The stylesheet.
 * @returns {{ preludes: string[], name: string, value: string }[]} Every declaration, in order.
 */
export const readCustomProperties = (source) => {
  const css = source.replaceAll(comment, "");

  /** @type {{ preludes: string[], name: string, value: string }[]} */
  const declarations = [];

  /** @type {string[]} */
  const preludes = [];
  let text = "";
  let depth = 0;

  const flush = () => {
    const groups = customProperty.exec(text.trim())?.groups;

    if (groups?.name !== undefined && groups.value !== undefined) {
      declarations.push({
        name: groups.name,
        preludes: [...preludes],
        value: groups.value.replaceAll(/\s+/gu, " ").trim(),
      });
    }

    text = "";
  };

  for (const character of css) {
    if (character === "(") {
      depth += 1;
    } else if (character === ")") {
      depth -= 1;
    }

    if (depth > 0) {
      text += character;
    } else if (character === "{") {
      preludes.push(text.trim().replaceAll(/\s+/gu, " "));
      text = "";
    } else if (character === "}") {
      flush();
      preludes.pop();
    } else if (character === ";") {
      flush();
    } else {
      text += character;
    }
  }

  return declarations;
};

const variable = /var\(/u;

/**
 * Replaces every `var()` with its value, following references and fallbacks.
 * @param {string} value - A declaration value.
 * @param {Scope} scope - The custom properties in force.
 * @param {string[]} [trail] - The names being resolved, to report a cycle.
 * @returns {string} The value without references.
 */
export const substitute = (value, scope, trail = []) => {
  const match = variable.exec(value);

  if (match === null) {
    return value;
  }

  const start = match.index + match[0].length;
  let end = start;

  for (let depth = 1; end < value.length; end += 1) {
    if (value[end] === "(") {
      depth += 1;
    } else if (value[end] === ")") {
      depth -= 1;
    }

    if (depth === 0) {
      break;
    }
  }

  const [name = "", ...fallback] = splitTopLevel(value.slice(start, end), ",");

  if (trail.includes(name)) {
    throw new Error(
      `Circular custom property: ${[...trail, name].join(" → ")}`
    );
  }

  const replacement = scope.get(name) ?? fallback.join(", ");

  if (replacement === "") {
    throw new Error(`Unknown custom property ${name} in "${value}"`);
  }

  const resolved = substitute(replacement, scope, [...trail, name]);

  return substitute(
    `${value.slice(0, match.index)}${resolved}${value.slice(end + 1)}`,
    scope,
    trail
  );
};

const mixPattern = /^color-mix\((?<body>[\s\S]+)\)$/u;
const relativePattern = /^oklch\(from (?<body>[\s\S]+)\)$/u;
const percentagePattern = /^(?<color>[\s\S]+?)\s+(?<amount>[\d.]+)%$/u;
const minimumPattern = /^min\(l, (?<limit>[\d.]+)\)$/u;

/** @param {string} text - One `color-mix()` operand. */
const operand = (text) => {
  const groups = percentagePattern.exec(text)?.groups;

  // oxlint-disable-next-line no-use-before-define -- the two parse each other's operands.
  return groups?.color === undefined
    ? { amount: undefined, color: toColor(text) }
    : // oxlint-disable-next-line no-use-before-define -- as above.
      { amount: Number(groups.amount) / 100, color: toColor(groups.color) };
};

/**
 * Evaluates the colour functions the theme uses. Anything else throws, so a new kind of value
 * in the web theme fails the build instead of reaching a device as a colour that draws nothing.
 * @param {string} text - A colour without `var()`.
 * @returns {Color} The colour.
 */
export const toColor = (text) => {
  const value = text.trim();
  const mix = mixPattern.exec(value)?.groups?.body;

  if (mix !== undefined) {
    const [method = "", first = "", second = ""] = splitTopLevel(mix, ",");
    const space = method.replace(/^in /u, "");
    const left = operand(first);
    const right = operand(second);
    const share = left.amount ?? 1 - (right.amount ?? 0.5);

    // `transparent` has no colour of its own, so only the other side's channels count.
    return Color.mix(left.color, right.color, 1 - share, {
      outputSpace: "srgb",
      premultiplied: true,
      space,
    });
  }

  const relative = relativePattern.exec(value)?.groups?.body;

  if (relative !== undefined) {
    const parts = splitTopLevel(relative, " ");
    const [lightness = "", chroma, hue] = parts.slice(-3);
    const limit = minimumPattern.exec(lightness)?.groups?.limit;

    if (limit === undefined || chroma !== "c" || hue !== "h") {
      throw new Error(`Unsupported relative colour: ${value}`);
    }

    const origin = toColor(parts.slice(0, -3).join(" ")).to("oklch");
    origin.l = Math.min(Number(origin.l), Number(limit));

    return origin;
  }

  return new Color(value);
};

/** @param {number} channel - A channel from 0 to 1. */
const toHexPair = (channel) =>
  Math.round(Math.min(Math.max(channel, 0), 1) * 255)
    .toString(16)
    .padStart(2, "0");

/**
 * @param {Color} color - A colour in any space.
 * @returns {string} The nearest sRGB colour as `#rrggbb`, or `#rrggbbaa` when translucent.
 */
export const toHex = (color) => {
  const srgb = color.to("srgb").toGamut({ method: "css" });
  const channels = srgb.coords.map((channel) => Number(channel ?? 0));
  const alpha = Number(srgb.alpha ?? 1);

  if (channels.some(Number.isNaN) || Number.isNaN(alpha)) {
    throw new TypeError(`Not a colour: ${String(color)}`);
  }

  const hex = `#${channels.map(toHexPair).join("")}`;

  const full = alpha >= 1 ? hex : `${hex}${toHexPair(alpha)}`;
  const pairs = full.slice(1).match(/../gu) ?? [];

  // `#ffffff33` as `#fff3`, which Stylelint asks for.
  return pairs.every(([first, second]) => first === second)
    ? `#${pairs.map(([first]) => first).join("")}`
    : full;
};

/**
 * Lays a translucent colour over an opaque one, as a state tint sits on a face.
 * @param {Color} over - The translucent colour.
 * @param {Color} under - The face.
 * @returns {Color} The colour that shows.
 */
export const composite = (over, under) => {
  const top = over.to("srgb");
  const bottom = under.to("srgb");
  const alpha = Number(top.alpha ?? 1);
  const underAlpha = Number(bottom.alpha ?? 1);
  const outAlpha = alpha + underAlpha * (1 - alpha);

  const [red = 0, green = 0, blue = 0] = top.coords.map(
    (channel, index) =>
      (Number(channel ?? 0) * alpha +
        Number(bottom.coords[index] ?? 0) * underAlpha * (1 - alpha)) /
      (outAlpha === 0 ? 1 : outAlpha)
  );

  return new Color("srgb", [red, green, blue], outAlpha);
};
