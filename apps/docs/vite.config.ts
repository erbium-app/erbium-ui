import { cp } from "node:fs/promises";

import { local as assetsBinding } from "@alchemy.run/cloudflare-runtime/core/bindings/assets/Assets";
import cloudflare from "@alchemy.run/cloudflare-runtime/vite";
import { publishRevisions } from "@erbium-ui/cli/src/publish";
import { icons } from "@erbium-ui/icons/vite";
import { sourceInspector } from "@erbium/devtools/vite";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

import { contentPlugin, docsCatalog, nativeCatalog } from "./content-plugin";
import { nativeSources } from "./native-registry.mjs";
import { registryPlugin } from "./registry-plugin.mjs";
import { staticContentPlugin } from "./static-content-plugin";
import { assets, compatibility } from "./worker.config";

const root = new URL("./", import.meta.url).pathname;

const { components, guides } = docsCatalog();

const pagePaths = [...guides, ...components, ...nativeCatalog()].map(
  (page) => page.href
);

export default defineConfig(({ isPreview }) => ({
  build: { cssMinify: "esbuild" },
  environments: {
    // Alchemy keeps Worker source maps for stack traces. Vite's CSS plugin strips
    // style imports from server chunks without a map, so Rolldown flags them.
    ssr: { build: { rolldownOptions: { checks: { sourcemapBroken: false } } } },
  },
  plugins: [
    sourceInspector(),
    // Alchemy injects its own Cloudflare plugin into deploy builds. Start's
    // prerender preview reopens this file without it, so preview keeps ours.
    process.env.ALCHEMY_CLOUDFLARE_VITE_INJECTED === "1" && isPreview !== true
      ? undefined
      : cloudflare({
          // An explicit date enables Node.js compatibility, a default since 2026-08-04.
          compatibilityDate: compatibility.date,
          // Deploys add the `ASSETS` binding themselves.
          worker: { assets, bindings: [assetsBinding("ASSETS")], name: "docs" },
        }),
    contentPlugin(),
    staticContentPlugin({
      pagePaths,
      root,
      toolingPlugins: () => [contentPlugin()],
    }),
    icons(),
    tailwindcss({ optimize: { minify: false } }),
    registryPlugin(),
    tanstackStart({
      pages: pagePaths.map((path) => ({ path })),
      prerender: { crawlLinks: false, enabled: true, failOnError: true },
      sitemap: { host: "https://ui.erbium.app" },
    }),
    // React Compiler through oxc-transform-react, the Rust port. Keep react() after
    // tanstackStart(): both run as "pre" plugins in array order, so the compiler
    // sees route components after Start splits them. Only client code is compiled.
    react({ compiler: true }),
    {
      async closeBundle() {
        if (this.environment.name !== "client") {
          return;
        }

        await Promise.all([
          publishRevisions(
            `${this.environment.config.build.outDir}/r/erbium`,
            true
          ),
          ...[
            ["../../packages/ui/public/r", "r/ui"],
            ["../../packages/showcase/public/r", "r/examples"],
            ["../../packages/ui-native/public/r", "r/native"],
          ].map(async ([source, target]) => {
            await cp(
              new URL(source, import.meta.url),
              `${this.environment.config.build.outDir}/${target}`,
              { recursive: true }
            );
          }),
        ]);

        // Its revisions stand beside the files copied above, so they wait for the folder.
        await publishRevisions(
          `${this.environment.config.build.outDir}/r/native`,
          true,
          nativeSources
        );
      },
      name: "erbium:start-assets",
    },
  ],
  preview: { host: "127.0.0.1", port: 3002, strictPort: true },
  resolve: { tsconfigPaths: true },
  server: { host: "127.0.0.1", port: 3001, strictPort: true },
}));
