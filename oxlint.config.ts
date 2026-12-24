import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import jsPlugins, { jsPluginSettings } from "ultracite/oxlint/js-plugins";
import react from "ultracite/oxlint/react";
import shadcn from "ultracite/oxlint/shadcn";
import tanstack from "ultracite/oxlint/tanstack";
import tanstackJsPlugins from "ultracite/oxlint/tanstack/js-plugins";
import vitest from "ultracite/oxlint/vitest";
import type { OxlintConfig } from "vite-plus/lint";

// eslint-plugin-sonarjs leaves choosing test files to the lint config (since
// 4.2.3 no rule reads the filename), and Ultracite enables these rules for every
// file. They are off in the root `rules` and turned on for test files below.
// `no-empty-test-file` takes only files that declare tests, so it must not match
// helpers or mocks.
const sonarTestFiles = ["**/*.{test,spec,cy}.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"];

const sonarTestRelatedFiles = [
  "**/*.{test,spec,cy,e2e,mock}.{js,mjs,cjs,jsx,ts,mts,cts,tsx}",
  "**/{__tests__,__mocks__}/**",
];

// Ultracite's preset stack, in the documented order:
// - core: the ESLint-equivalent rule floor.
// - react: react, react-perf, and jsx-a11y.
// - tanstack: file-based route filenames (`__root.tsx`, `$slug.tsx`).
// - vitest: rules for `*.test.*` files (packages/react).
// - js-plugins: eslint-plugin-github, eslint-plugin-sonarjs, and React Doctor,
//   run through oxlint's JS plugin bridge for ESLint parity.
// - tanstack/js-plugins: React Doctor's TanStack Router/Start/Query rules.
// - anti-slop and shadcn last: later presets win conflicts, and anti-slop
//   turns off the core rules whose autofixes loop against its own.
export default {
  env: core.env,
  extends: [
    core,
    react,
    tanstack,
    vitest,
    jsPlugins,
    tanstackJsPlugins,
    antiSlop,
    shadcn,
  ],
  // Core's canonical ignore list already covers node_modules, dist,
  // storybook-static, and generated files (`**/*.gen.*` matches
  // routeTree.gen.ts). The Cloudflare/SSR build outputs and the registry
  // build dir come from this repo's .gitignore.
  ignorePatterns: [
    ...(core.ignorePatterns ?? []),
    "**/dist-ssr",
    "packages/ui/.registry-build",
    // Vendored agent skills are third-party and update from their source (oxfmt skips
    // them for the same reason). `.claude/skills` mirrors `.agents/skills`.
    ".agents/skills/**",
    ".claude/skills/**",
  ],
  jsPlugins: [
    // Re-declared on the root config so dependency analyzers (Knip) can see
    // the plugin packages; oxlint loads them from the extended presets either
    // way. `jsPlugins.jsPlugins` already lists React Doctor, which
    // tanstack/js-plugins also loads.
    ...jsPlugins.jsPlugins,
    ...shadcn.jsPlugins,
    { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
    { name: "erbium-typography", specifier: "./scripts/typography-lint.mjs" },
    { name: "erbium-sizing", specifier: "./scripts/sizing-lint.mjs" },
    {
      name: "better-tailwindcss",
      specifier: "eslint-plugin-better-tailwindcss",
    },
    { name: "erbium-controls", specifier: "./scripts/controls-lint.mjs" },
  ],
  overrides: [
    {
      files: sonarTestFiles,
      rules: { "sonarjs/no-empty-test-file": "error" },
    },
    {
      files: sonarTestRelatedFiles,
      rules: {
        "sonarjs/no-debug-commands-in-ui-tests": "error",
        "sonarjs/no-fixed-wait-in-tests": "error",
        "sonarjs/prefer-cypress-should": "error",
      },
    },
    {
      files: ["packages/showcase/src/**/*.{ts,tsx}"],
      rules: { "erbium-controls/use-slider": "error" },
    },
    {
      // Native elements go through their Erbium component; the rule maps each tag to its
      // replacement and the files that build it. packages/react is headless and builds its
      // own elements.
      files: [
        "packages/ui/src/**/*.tsx",
        "packages/showcase/src/**/*.tsx",
        "apps/*/src/**/*.tsx",
      ],
      rules: { "erbium-controls/use-component": "error" },
    },
    {
      // Components take theme decisions from tokens; showcases and apps may
      // still compose per theme.
      files: ["packages/ui/src/**/*.{ts,tsx}"],
      rules: {
        "erbium-controls/no-theme-variant": "error",
        "erbium-controls/use-surface-elevation": "error",
      },
    },
    {
      // Oxlint 1.97.0 crashes this rule on a `declare module`, `declare global` or `namespace`
      // block: https://github.com/oxc-project/oxc/issues/30960. Drop this once it is fixed.
      files: [
        "**/*.d.ts",
        "apps/website/src/chat/*.server.ts",
        "packages/ui/src/blocks/app-shell.tsx",
        "packages/ui/src/components/skeleton.tsx",
      ],
      rules: { "anti-slop/require-readable-spacing": "off" },
    },
    {
      // The one home of the copy icon and of the clipboard write.
      files: [
        "packages/ui/src/blocks/copy-button.tsx",
        "packages/ui/src/lib/copy-to-clipboard.ts",
      ],
      rules: { "erbium-controls/use-copy-button": "off" },
    },
    {
      // Showcase catalogs import each variant twice: once as the rendered
      // component and once as its source text via Vite's `?raw` suffix. Those
      // are distinct modules for the bundler, but oxlint's import/no-duplicates
      // strips the query string and flags them as duplicates — and its "merge
      // these imports" advice is impossible here because both imports are
      // default imports (one default export per module).
      files: ["packages/showcase/src/**/catalog.tsx"],
      rules: { "import/no-duplicates": "off" },
    },
    {
      files: [
        "packages/ui/src/classes/{button,input,textarea,toggle}.ts",
        "packages/ui/src/lib/sidebar-styles.ts",
        "packages/ui/src/components/{select,toggle,tabs,number-field,input-group,menubar,toolbar,otp-field}.tsx",
      ],
      rules: { "erbium-sizing/use-geometry": "error" },
    },
    {
      files: [
        "packages/ui/src/**/*.{ts,tsx}",
        "packages/showcase/src/**/*.{ts,tsx}",
        "apps/storybook/**/*.{ts,tsx}",
        "apps/website/src/**/*.{ts,tsx}",
        "apps/docs/src/{components,features}/**/*.{ts,tsx}",
      ],
      rules: {
        "erbium-sizing/use-component-geometry": "error",
        "erbium-sizing/use-overlay-layout": "error",
        "erbium-sizing/use-space": "error",
        "erbium-sizing/use-nested-radius": "error",
        "erbium-sizing/use-touch-target": "error",
        "erbium-controls/use-surface-invalid": "error",
        "erbium-typography/use-roles": "error",
        "shadcn/no-inline-styles": [
          "error",
          {
            allow: ["*"],
            deny: [
              "font",
              "font-size",
              "font-family",
              "font-weight",
              "font-variation-settings",
              "line-height",
              "letter-spacing",
            ],
            message:
              "Typography comes from Erbium text roles. Move font styling into the shared typography tokens.",
          },
        ],
      },
    },
    {
      // Base UI owns these component styles. Some components intentionally
      // use calculated OKLCH/color-mix values that are not application tokens.
      files: ["packages/ui/src/components/**/*.{ts,tsx}"],
      rules: {
        "shadcn/no-arbitrary-values": "off",
        "shadcn/no-restyle": "off",
        "shadcn/require-static-classes": "off",
      },
    },
    {
      // TanStack Router models not-found and redirect results as plain
      // control-flow objects rather than Error instances, and loaders are
      // expected to `throw notFound()` / `throw redirect()`. The rule only
      // understands Error subclasses, so it rejects every route loader that
      // guards a missing record or performs a redirect.
      files: [
        "apps/docs/src/routes/**/*.{ts,tsx}",
        "apps/website/src/routes/**/*.{ts,tsx}",
      ],
      rules: { "typescript/only-throw-error": "off" },
    },
  ],
  rules: {
    "erbium-controls/use-copy-button": "error",
    // Kbd inside a button or a menu item: use ButtonShortcut, MenuShortcut or CommandShortcut.
    "erbium-controls/use-shortcut-part": "error",
    // Core leaves no-console off; Erbium keeps the warning so stray logging
    // surfaces in review without failing the gate.
    "no-console": "warn",
    "no-debugger": "error",
    // Matches Tailwind IntelliSense's suggestCanonicalClasses. Collapsing `h-4 w-4` is
    // left out, and logical properties stay logical to preserve RTL.
    "better-tailwindcss/enforce-canonical-classes": [
      "error",
      { collapse: false, logical: false },
    ],
    "better-tailwindcss/no-conflicting-classes": "error",
    "better-tailwindcss/no-deprecated-classes": "error",
    "better-tailwindcss/no-duplicate-classes": "error",
    "better-tailwindcss/no-unnecessary-whitespace": "error",
    // Imports never climb with `../`: a package uses the `#` aliases in its package.json, an app
    // uses `@/`, and another package is imported by name.
    "import/no-relative-parent-imports": "error",
    // Test-only Sonar rules; the overrides above turn them on for test files.
    "sonarjs/no-debug-commands-in-ui-tests": "off",
    "sonarjs/no-empty-test-file": "off",
    "sonarjs/no-fixed-wait-in-tests": "off",
    "sonarjs/prefer-cypress-should": "off",
    // A focusable separator is a widget: the window splitter pattern gives it a value and arrow
    // keys. The rule knows separators only as static dividers. `tabpanel` is its own default.
    "jsx-a11y/no-noninteractive-tabindex": [
      "error",
      { roles: ["tabpanel", "separator"] },
    ],
    // Sonar's default camelCase pattern rejects React components, which must
    // be PascalCase for JSX to treat them as components.
    "sonarjs/function-name": [
      "error",
      { format: "^(?:[_a-z][a-zA-Z0-9]*|[A-Z][a-zA-Z0-9]*)$" },
    ],
    // `prop?: T | undefined` is deliberate: registry components are copied into
    // projects that may enable exactOptionalPropertyTypes, where the explicit
    // `| undefined` lets callers pass a possibly-undefined value (as Base UI's
    // own prop types do).
    "sonarjs/no-redundant-optional": "off",
    "shadcn/no-restyle": [
      "error",
      {
        allow: ["*"],
        deny: ["[--surface-face:*]", "*:[--surface-face:*]"],
      },
    ],
    // One icon system: a second library adds its own weight, sizes and bundle cost.
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            group: [
              "@hugeicons/*",
              "@phosphor-icons/*",
              "@tabler/icons*",
              "lucide*",
              "react-icons*",
            ],
            message:
              'Draw icons with Icon from "@erbium/ui/components/icon". Add a missing one as an SVG in packages/icons/svg.',
          },
        ],
      },
    ],
    "vite-plus/prefer-vite-plus-imports": "error",
  },
  settings: {
    // Oxlint does not merge `settings` from extended configs, so the root
    // config applies the js-plugins settings itself (React Doctor's curated
    // mode for ported rules such as only-export-components).
    ...jsPluginSettings,
    "better-tailwindcss": {
      cwd: "packages/ui",
      entryPoint: "src/styles/globals.css",
      // Components pass classes through `viewportClassName`-style props and keep them in
      // `…ClassName` constants and maps, beyond the plugin's `className` defaults.
      selectors: {
        extends: [
          { kind: "attribute", name: ".*ClassName" },
          {
            kind: "variable",
            name: ".*ClassName",
            match: [{ type: "strings" }, { type: "objectValues" }],
          },
        ],
      },
    },
    shadcn: {
      ui: ["@erbium/ui/components", "@erbium/ui/blocks"],
      // `buttonVariants` is a cva function, so its calls produce design-system classes the
      // rules can read. This lets `Link` take button styling without a dynamic-class error.
      variantFunctions: ["buttonVariants"],
    },
  },
} satisfies OxlintConfig;
