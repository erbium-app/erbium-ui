/*
 * Proves that every class name in the native sources does something on a phone. Uniwind drops
 * what React Native cannot do without a word: `hover:`, `group-*`, `has-*`, child selectors, and
 * any misspelt name. This finds the class strings in the sources, runs Uniwind's own compiler for
 * iOS and Android, and resolves every style in light and dark.
 *
 *   node scripts/check-classes.mjs [file or folder…]   (default: src and apps/native)
 */
import { existsSync } from "node:fs";
import {
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

import { parseSync } from "vite-plus";

const root = path.dirname(import.meta.dirname);
const require = createRequire(import.meta.url);

/** @type {{ compileStyles: (options: { entry: string, platform: "ios" | "android", root: string, types: string }) => Promise<string> }} */
const { compileStyles } = require("./uniwind-compiler.cjs");

/** @type {typeof import("culori")} */
const culori = createRequire(require.resolve("uniwind/metro"))("culori");

/* These compile but do the wrong thing here. */
const banned = [
  {
    pattern:
      /^font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/u,
    reason:
      "a weight cannot pick a font file; use font-sans-medium or the like",
  },
  {
    pattern: /^(?:left|right|ml|mr|pl|pr|rounded-[lr]|border-[lr])-/u,
    reason:
      "a physical side does not follow the reading direction; use start or end",
  },
  {
    pattern: /^(?:transition|duration|ease|animate)(?:-|$)/u,
    reason: "movement comes from lib/motion, which follows reduced motion",
  },
];

/**
 * @param {string} target - A file or a folder.
 * @returns {Promise<string[]>} The TypeScript sources in it, without tests.
 */
const sourcesIn = async (target) => {
  const info = await stat(target);

  if (info.isFile()) {
    return [target];
  }

  const entries = await readdir(target, {
    recursive: true,
    withFileTypes: true,
  });

  return entries
    .filter(
      (entry) => entry.isFile() && /(?<!\.test|\.d)\.tsx?$/u.test(entry.name)
    )
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => !file.includes("node_modules"));
};

const classCalls = new Set(["cn", "cva", "scoped"]);
const classNames = /^(?!from).*(?:^c|C)lassNames?$/u;

/** @typedef {{ end: number, start: number, type: string, [key: string]: any }} SyntaxNode */

/** Operators whose result can be one of their sides: `on && "p-2"`, `size ?? "p-2"`. */
const passing = new Set(["&&", "??", "||"]);

/**
 * Whether a string is written where class names go: a `className` prop or value, a constant named
 * for one, or an argument of `cn`, `cva` or `scoped`.
 * @param {SyntaxNode[]} parents - What the string is in, outermost first.
 * @param {SyntaxNode} node - The string.
 */
const isClassPosition = (parents, node) => {
  let child = node;

  for (const parent of parents.toReversed()) {
    switch (parent.type) {
      case "JSXAttribute": {
        return classNames.test(parent.name.name);
      }

      case "CallExpression": {
        return parent.callee !== child && classCalls.has(parent.callee.name);
      }

      case "VariableDeclarator": {
        return classNames.test(parent.id.name ?? "");
      }

      case "Property": {
        if (parent.key === child) {
          return false;
        }

        if (classNames.test(parent.key.name ?? parent.key.value ?? "")) {
          return true;
        }

        break;
      }

      case "ConditionalExpression": {
        if (parent.test === child) {
          return false;
        }

        break;
      }

      case "LogicalExpression": {
        if (!passing.has(parent.operator)) {
          return false;
        }

        break;
      }

      case "BinaryExpression":
      case "JSXElement":
      case "TSLiteralType":
      case "ExpressionStatement": {
        return false;
      }

      default: {
        break;
      }
    }

    child = parent;
  }

  return false;
};

/**
 * @param {string} file - A source file.
 * @returns {Promise<{ file: string, line: number, name: string }[]>} Its class names.
 */
const classesOf = async (file) => {
  const text = await readFile(file, "utf-8");
  const { errors, program } = parseSync(file, text);

  if (errors.length > 0) {
    throw new Error(`${file}: ${errors[0].message}`);
  }

  /** @type {{ file: string, line: number, name: string }[]} */
  const found = [];

  /**
   * @param {SyntaxNode} node - Where to look.
   * @param {SyntaxNode[]} parents - What it is in.
   */
  const visit = (node, parents) => {
    // The defaults of a `cva` name variants, not classes.
    if (node.type === "Property" && node.key.name === "defaultVariants") {
      return;
    }

    let value;

    if (node.type === "Literal" && typeof node.value === "string") {
      ({ value } = node);
    } else if (node.type === "TemplateElement") {
      value = node.value.cooked;
    }

    if (value !== undefined && isClassPosition(parents, node)) {
      const line = text.slice(0, node.start).split("\n").length;

      for (const name of value.split(/\s+/u).filter(Boolean)) {
        found.push({ file, line, name });
      }
    }

    const inside = [...parents, node];

    for (const child of Object.values(node).flat()) {
      if (
        child !== null &&
        typeof child === "object" &&
        typeof child.type === "string"
      ) {
        visit(child, inside);
      }
    }
  };

  visit(program, []);

  return found;
};

/** A stand-in for Uniwind's runtime: a phone, in one theme. */
const createRuntime = (theme) => ({
  colorMix: (color, weight) => `mix(${color}, ${weight})`,
  colorScheme: theme,
  currentThemeName: theme,
  cubicBezier: () => "",
  fontScale: (value) => value,
  hairlineWidth: 0.5,
  insets: { bottom: 0, left: 0, right: 0, top: 0 },
  orientation: "portrait",
  lightDark: (light, dark) => (theme === "dark" ? dark : light),
  // As Uniwind's own runtime does it. What it cannot read, a phone cannot either.
  parseColor: (type, color) =>
    culori.formatHex8(culori.parse(`${type}(${color})`)) ?? "undefined",
  pixelRatio: (value) => value * 3,
  platformColor: (ios) => ios,
  rtl: false,
  screen: { height: 844, width: 390 },
});

/** Style properties browsers know and React Native does not. */
const webOnly =
  /^(?:animation|transition|boxOrient|WebkitLineClamp|gridTemplate|whiteSpace|textOverflow|clip|touchAction|float|willChange|wordBreak|overflowWrap)/u;

/** Sides that ignore the reading direction, and win over the `px-*` a caller adds. */
const physicalSide = /^(?:padding|margin)(?:Left|Right)$/u;

/** Classes that only pass a value on to another class. */
const partial = /^(?:from|via|to|bg-linear|bg-radial)-/u;

/** The variables Tailwind's utilities pass to each other; unset ones have a fallback. */
const internalVariable = /^--(?:tw|uniwind)-/u;

/**
 * Resolves one class in one theme, and says what is wrong with it.
 * @param {any} table - Uniwind's compiled table.
 * @param {string} name - The class.
 * @param {string} theme - The theme.
 * @returns {string | undefined} The problem.
 */
const problemOf = (table, name, theme) => {
  const styles = table.stylesheet[name];

  if (styles === undefined) {
    return "is unknown, or uses a selector React Native has no answer to";
  }

  const entries = styles.flatMap((style) => style.entries);

  if (entries.length === 0) {
    return "compiles to no style";
  }

  const utility = name.slice(name.lastIndexOf(":") + 1);

  if (
    entries.every(([key]) => key.startsWith("--")) &&
    !partial.test(utility)
  ) {
    return "sets a variable nothing reads";
  }

  const webEntry = entries.find(([key]) => webOnly.test(key));

  if (webEntry !== undefined) {
    return `sets ${webEntry[0]}, which only browsers know`;
  }

  const physicalEntry = entries.find(([key]) => physicalSide.test(key));

  if (physicalEntry !== undefined) {
    return `sets ${physicalEntry[0]}, a side that ignores the reading direction`;
  }

  const themeVars = table.scopedVars[`__uniwind-theme-${theme}`] ?? {};

  const own = Object.fromEntries(
    entries.filter(([key]) => key.startsWith("--"))
  );

  const all = { ...table.vars, ...themeVars, ...own };

  /** @type {string | undefined} */
  let missing;

  // Reading a variable nothing defines is how a style quietly comes out as `undefined`.
  const vars = new Proxy(all, {
    get: (target, key) => {
      if (
        typeof key === "string" &&
        !(key in target) &&
        !internalVariable.test(key)
      ) {
        missing = key;
      }

      return target[key];
    },
  });

  for (const [key, resolve] of entries) {
    if (key === "experimental_backgroundImage" && partial.test(utility)) {
      continue;
    }

    const value = resolve(vars);

    if (missing !== undefined) {
      return `needs ${missing}, which the ${theme} theme does not define`;
    }

    if (key.startsWith("--")) {
      continue;
    }

    const text =
      typeof value === "object" ? JSON.stringify(value) : String(value);

    if (key === "display" && !["contents", "flex", "none"].includes(text)) {
      return `sets display: ${text}, which React Native does not have`;
    }

    if (
      value === undefined ||
      /\bNaN\b/u.test(text) ||
      (/\bundefined\b/u.test(text) && !text.includes("undefined, "))
    ) {
      return `gives ${key}: ${text} in the ${theme} theme`;
    }
  }

  return;
};

const targets = process.argv.slice(2);

const defaults = [
  path.join(root, "src"),
  path.join(root, "../../apps/native/app"),
  path.join(root, "../../apps/native/src"),
].filter(existsSync);

const files = await Promise.all(
  (targets.length > 0 ? targets : defaults).map(sourcesIn)
);

const uses = (await Promise.all(files.flat().map(classesOf))).flat();
const names = [...new Set(uses.map(({ name }) => name))];

// Tailwind reads the names from a file, so the check sees exactly what it collected.
const probe = path.join(root, "src/styles/.classes.css");
const temporary = await mkdtemp(path.join(tmpdir(), "erbium-classes-"));

await writeFile(
  probe,
  `@import "tailwindcss";\n@import "uniwind";\n@import "./erbium.css";\n@source inline(${JSON.stringify(names.join(" "))});\n`
);

/** @type {Map<string, string>} */
const problems = new Map();

try {
  for (const name of names) {
    const utility = name.slice(name.lastIndexOf(":") + 1).replace(/^-/u, "");
    const rule = banned.find(({ pattern }) => pattern.test(utility));

    if (rule !== undefined) {
      problems.set(name, rule.reason);
    }
  }

  for (const platform of /** @type {const} */ (["ios", "android"])) {
    // One after the other: the compiler works from the process's folder.
    // oxlint-disable-next-line no-await-in-loop -- as above.
    const code = await compileStyles({
      entry: path.relative(root, probe),
      types: path.join(temporary, "uniwind.d.ts"),
      platform,
      root,
    });

    for (const theme of ["light", "dark"]) {
      // oxlint-disable-next-line no-eval -- Uniwind's output is a module body, made here from this repository's own files.
      const table = (0, eval)(`(${code})`)(createRuntime(theme));

      for (const name of names) {
        const other = platform === "ios" ? "android:" : "ios:";

        const problem = name.startsWith(other)
          ? undefined
          : problemOf(table, name, theme);

        if (problem !== undefined && !problems.has(name)) {
          problems.set(name, `${problem} (${platform})`);
        }
      }
    }
  }
} finally {
  await Promise.all([
    rm(probe, { force: true }),
    rm(temporary, { force: true, recursive: true }),
  ]);
}

for (const { file, line, name } of uses) {
  const problem = problems.get(name);

  if (problem !== undefined) {
    console.error(
      `${path.relative(process.cwd(), file)}:${line}  ${name}  ${problem}`
    );
  }
}

if (problems.size > 0) {
  console.error(
    `\n${problems.size} of ${names.length} class names do not work on a phone.`
  );
  process.exitCode = 1;
} else {
  console.log(
    `${names.length} class names work on iOS and Android, in light and dark.`
  );
}
