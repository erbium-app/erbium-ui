import ultracite from "ultracite/oxfmt";
import type { OxfmtConfig } from "vite-plus/fmt";

export default {
  ...ultracite,
  // Vendored skill content is third-party; reformatting it breaks skill update hashes.
  ignorePatterns: [
    "**/dist/**",
    "**/storybook-static/**",
    "**/routeTree.gen.ts",
    "**/.agents/skills/**",
    // The icon generator formats its own output, and its check compares it byte for byte.
    "packages/icons/src/generated/**",
  ],
  // Sort Tailwind classes against Erbium's theme so custom utilities and
  // variants sort like built-in ones. Setting this replaces the preset's
  // value, so spread it to keep its `functions` list. An unresolved path
  // turns sorting off silently; check that classes still sort after moving
  // the stylesheet.
  sortTailwindcss: {
    ...ultracite.sortTailwindcss,
    stylesheet: "./packages/ui/src/styles/globals.css",
  },
} satisfies OxfmtConfig;
