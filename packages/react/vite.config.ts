import { defineConfig } from "vite-plus";

import entries from "./entries.json" with { type: "json" };

/*
 * `entries.json` lists the published entries. Client entries export components or hooks, and
 * `scripts/finalize-dist.mjs` marks each with "use client" so React Server Components frameworks
 * treat it as a client boundary. Server entries are pure and stay unmarked.
 */

const source = (entry: string) => `src/${entry}.ts`;

export default defineConfig({
  pack: {
    clean: true,
    // Declaration files come from tsrs, the compiler Vite+ type checks with.
    dts: { generator: "tsrs" },
    entry: Object.fromEntries(
      [
        ...entries.client,
        ...entries.server,
        ...Object.keys(entries.facades),
        ...Object.values(entries.facades),
      ].map((entry) => [entry, source(entry)])
    ),
    format: ["esm"],
    outDir: "dist",
    platform: "neutral",
    // Keep the client re-export in its own module so the public facade stays server-safe.
    plugins: [
      {
        name: "filters-client-boundary",
        resolveId(id, importer) {
          if (
            id === "./client" &&
            importer?.endsWith("/src/filters/index.ts") === true
          ) {
            return { external: true, id: "./client.js" };
          }

          return null;
        },
      },
    ],
    sourcemap: false,
    target: "es2022",
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "test/**/*.test.ts"],
    setupFiles: ["./test/setup.ts"],
  },
});
