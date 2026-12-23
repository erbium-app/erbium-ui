import { iconDefinitions } from "@erbium-ui/icons";
import type { IconName } from "@erbium-ui/icons";
import { spriteSheets } from "@erbium-ui/icons/sprite";

type IconRules = Readonly<Record<string, IconName>>;

const javascriptIcon: IconName = "lang-javascript-duo";
const typescriptIcon: IconName = "lang-typescript-duo";
const tableIcon: IconName = "file-table-duo";
const archiveIcon: IconName = "file-zip-duo";

const byFileName = {
  ".gitattributes": "git",
  ".gitignore": "git",
  ".gitmodules": "git",
  ".npmrc": "npm-duo",
  "bun.lock": "bun",
  "bun.lockb": "bun",
  dockerfile: "docker",
  "package-lock.json": "npm-duo",
  "package.json": "npm-duo",
} satisfies IconRules;

// Matched against the basename, so tool configs resolve to their tool.
const byFileNameContains = {
  ".eslintrc": "eslint",
  ".prettierrc": "prettier",
  "biome.json": "biome",
  "docker-compose": "docker",
  "eslint.config": "eslint",
  "next.config": "nextjs",
  "oxfmt.config": "oxc",
  "oxlint.config": "oxc",
  "prettier.config": "prettier",
  "tailwind.config": "tailwind",
  "vite.config": "vite",
  "webpack.config": "webpack",
} satisfies IconRules;

const byFileExtension = {
  astro: "astro",
  avif: "image-duo",
  bash: "bash-duo",
  c: "lang-c",
  cc: "lang-c",
  cjs: javascriptIcon,
  cpp: "lang-c",
  css: "lang-css-duo",
  csv: tableIcon,
  cts: typescriptIcon,
  gif: "image-duo",
  go: "lang-go",
  gql: "graphql",
  graphql: "graphql",
  gz: archiveIcon,
  h: "lang-c",
  hpp: "lang-c",
  htm: "lang-html-duo",
  html: "lang-html-duo",
  ico: "image-duo",
  jpeg: "image-duo",
  jpg: "image-duo",
  js: javascriptIcon,
  json: "braces",
  json5: "braces",
  jsonc: "braces",
  jsx: "react",
  md: "lang-markdown",
  mdx: "lang-markdown",
  mjs: javascriptIcon,
  mts: typescriptIcon,
  otf: "font",
  png: "image-duo",
  py: "lang-python",
  rb: "lang-ruby",
  rs: "lang-rust",
  sass: "sass",
  scss: "sass",
  sh: "bash-duo",
  sql: tableIcon,
  svelte: "svelte",
  svg: "svg-2",
  swift: "lang-swift",
  tar: archiveIcon,
  tf: "terraform",
  ts: typescriptIcon,
  tsv: tableIcon,
  tsx: "react",
  ttf: "font",
  txt: "file-text-duo",
  vue: "vue",
  wasm: "wasm-duo",
  webp: "image-duo",
  woff: "font",
  woff2: "font",
  yaml: "yml",
  yml: "yml",
  zig: "zig",
  zip: archiveIcon,
  zsh: "bash-duo",
} satisfies IconRules;

const fallback: IconName = "file-duo";

const ruleFor = (rules: IconRules, key: string): IconName | undefined =>
  rules[key];

const extensionCandidates = (fileName: string) => {
  const segments = fileName.split(".");

  // `a.spec.ts` tries `spec.ts` and then `ts`; a leading dot is not an extension.
  return segments
    .slice(1)
    .map((_, index) => segments.slice(index + 1).join("."));
};

/** The icon for a file path: exact name, then tool-config name, then extension. */
const fileIconName = (path: string): IconName => {
  const fileName = (path.split("/").at(-1) ?? path).toLowerCase();
  const exact = ruleFor(byFileName, fileName);

  if (exact) {
    return exact;
  }

  for (const [needle, icon] of Object.entries(byFileNameContains)) {
    if (fileName.includes(needle)) {
      return icon;
    }
  }

  for (const extension of extensionCandidates(fileName)) {
    const icon = ruleFor(byFileExtension, extension);

    if (icon) {
      return icon;
    }
  }

  return fallback;
};

// Pierre's tree renders icons through a sprite injected into its shadow root.
// Give it the file-type group plus the few interface glyphs its slots need, so
// the tree draws the same artwork as the rest of the system.
const treeInterfaceIcons = [
  "chevron-down",
  "lock",
  "more-horizontal",
] as const satisfies IconName[];

const symbolMarkup = (sheet: string, name: IconName) => {
  const match = new RegExp(
    `<symbol[^>]*\\sid="${iconDefinitions[name].id}"[\\s\\S]*?</symbol>`,
    "u"
  ).exec(sheet);

  return match?.[0] ?? "";
};

const { files } = spriteSheets;

const treeSpriteSheet = `${files.slice(0, files.lastIndexOf("</svg>"))}${treeInterfaceIcons
  .map((name) => symbolMarkup(spriteSheets.ui, name))
  .join("\n")}\n</svg>\n`;

const treeIcon = (name: IconName) => {
  const { id, viewBox } = iconDefinitions[name];

  return { name: id, viewBox };
};

const treeIcons = (rules: IconRules) =>
  Object.fromEntries(
    Object.entries(rules).map(([key, name]) => [key, treeIcon(name)])
  );

const fileTreeIcons = {
  byFileExtension: treeIcons(byFileExtension),
  byFileName: treeIcons(byFileName),
  byFileNameContains: treeIcons(byFileNameContains),
  colored: false,
  remap: {
    "file-tree-icon-chevron": treeIcon("chevron-down"),
    "file-tree-icon-ellipsis": treeIcon("more-horizontal"),
    "file-tree-icon-file": treeIcon(fallback),
    "file-tree-icon-lock": treeIcon("lock"),
  },
  set: "none",
  spriteSheet: treeSpriteSheet,
} as const;

export { fileIconName, fileTreeIcons };
