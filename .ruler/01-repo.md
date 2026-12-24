# Repository

- Bun workspaces with Vite+. Styled components and the registry live in `packages/ui`, headless primitives in `packages/react`, logic they share with React Native in `packages/core`, and app composition in `apps/` (website, Storybook, docs).
- Reuse shared primitives, follow shadcn patterns, and preserve RTL. Only the `packages/react` build may emit `"use client"`.
- A docs page needs `packages/showcase/src/<name>/catalog.tsx`, `packages/content/components/<name>/index.md` with one `<variant>.md` per story, and the name in `packages/content/src/sections.json`, whose section (Components, Blocks…) sets the URL. Component CSS goes in `packages/ui/src/styles/<name>.css`, imported by `globals.css`.
- `registry:check` reports a stale registry until the regenerated output is committed.
- Never edit `AGENTS.md` directly: Ruler generates it. Edit `.ruler/`, then run `vp run ruler:apply`.

## Reading

- Read only files the task touches. Never read generated output: `packages/*/registry.json`, `packages/*/public/r/`, `packages/showcase/manifest.json`, `dist/`, `bun.lock`. Regenerate it instead.
- Keep it out of diffs and logs too: `git diff -- . ':!**/public/r/**' ':!**/registry.json' ':!**/manifest.json'`, and likewise for `git show` and `git log -p`. Unrelated files poison the context.

## Imports

- Never climb with `../`; the linter rejects it. Import a sibling with `./`, another package by name, and anything else in the same package through an alias: `@/` in apps and the `#` entries of `package.json#imports` in packages.
- Don't write `.ts` or `.tsx` in import specifiers. In `packages/react` and `packages/showcase`, `#*` lists the bare path (for Vite) and then `.ts` and `.tsx` (for TypeScript). Plain Node reads only the first, so a module it imports through an alias needs an exact key, such as `#docs/local-imports`. Builds rewrite the aliases for the registry and npm.
- The docs build fails on a link to a page or heading that does not exist. Link to the page's section, such as `/docs/blocks/copy-button`.

## Tooling and checks

- Use `vp install/add/remove` for dependencies, `vp run` for scripts, `vp exec` for local binaries, `vp dlx` for one-off packages, and `vpx` for TypeScript scripts. Vite+ docs are in `node_modules/vite-plus/docs`.
- Upgrade dependencies with `vp run update`, not `taze` alone: `scripts/sync-peers.ts` then moves the published peer ranges with the catalog.
- Use `vp test` (imports from `vite-plus/test`) and `vp pack` for libraries and the CLI. Keep existing Ultracite configs.
- Tailwind class fixes come from `eslint-plugin-better-tailwindcss` via oxlint (`vp check --fix <files>`). Name class constants and props `…ClassName` so it reads them. Never run `--fix` on vendored `.agents/skills`.
- Check edited files with `vp check <files>`, CSS with `vp exec stylelint <files>`, and Markdown, JSON, or YAML with `vp fmt --check <files>`. For types only, use `vp check --no-fmt --no-lint`. Check importers when changing an exported API.
- Don't add diagnostics or ignore existing ones outside scope. Justify any suppression inline.
- Verify with tests and checks only, and add or update tests when behavior changes (`vp run react:test` for primitives). Don't start dev servers, Storybook, docs, or a browser; the user reviews visual changes.
- `vp run check` is the full check (format, lint, type check, Stylelint) and reports all of them in one pass. For a faster loop, run `vp check <files>` on touched files, `vp check --no-fmt --no-lint` for types only, and `vp test run <path>` for a single test file. `vp run ready` runs a full check and build. Run Knip only for unused-code work.

## Skills and commits

- Before substantial work, run `vp exec intent list` and load the best match with `vp exec intent load <package>#<skill>`.
- Work on `main`. Use lowercase conventional commits with an imperative subject and a body for nontrivial changes. Keep hooks enabled and omit AI attribution.
