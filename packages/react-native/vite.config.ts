import { defineConfig } from "vite-plus";

import entries from "./entries.json" with { type: "json" };

export default defineConfig({
  pack: {
    clean: true,
    // Declaration files come from tsrs, the compiler Vite+ type checks with.
    dts: { generator: "tsrs" },
    entry: Object.fromEntries(
      entries.entries.map((entry) => [
        `${entry}/index`,
        `src/${entry}/index.tsx`,
      ])
    ),
    format: ["esm"],
    outDir: "dist",
    platform: "neutral",
    sourcemap: false,
    // Metro compiles dependencies again with the app's own Babel preset.
    target: "es2022",
  },
});
