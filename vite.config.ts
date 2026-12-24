import { defineConfig } from "vite-plus";

import fmt from "./oxfmt.config.ts";
import lint from "./oxlint.config.ts";

export default defineConfig({
  fmt,
  lint: {
    ...lint,
    options: { typeAware: true, typeCheck: true },
  },
  run: {
    // Checks, generators, dev servers, and infrastructure commands must execute.
    // Opt into build caching with vp run build:cached.
    cache: { scripts: false, tasks: true },
  },
  test: {
    // A root run ignores package configs unless each one is listed as a project. Without them
    // `vp test run <path>` loses the package's environment, setup files and path aliases.
    projects: [
      "packages/{cli,core,fonts,icons,react,ui}/vite.config.ts",
      "apps/website/vite.config.ts",
      // These tests need no config. The docs Vite config starts a Worker, so it stays out.
      {
        test: {
          include: [
            "apps/docs/*.test.ts",
            "packages/showcase/src/**/*.test.{ts,tsx}",
            "scripts/**/*.test.ts",
          ],
          name: "repo",
        },
      },
    ],
  },
  staged: {
    "*": "vp check --fix",
  },
});
