# Repository

- Bun workspaces with Vite+. Styled components and the registry live in `packages/ui`, headless primitives in `packages/react`, and app composition in `apps/` (website, Storybook, docs).
- Reuse shared primitives, follow shadcn patterns, and preserve RTL. Only the `packages/react` build may emit `"use client"`.

## Tooling and checks

- Use `vp install/add/remove` for dependencies, `vp run` for scripts, `vp exec` for local binaries, `vp dlx` for one-off packages, and `vpx` for TypeScript scripts. Vite+ docs are in `node_modules/vite-plus/docs`.
- Use `vp test` (imports from `vite-plus/test`) and `vp pack` for libraries and the CLI. Keep existing Ultracite configs.
- Check edited files with `vp check <files>`, CSS with `vp exec stylelint <files>`, and Markdown, JSON, or YAML with `vp fmt --check <files>`. For types only, use `vp check --no-fmt --no-lint`. Check importers when changing an exported API.
- Don't add diagnostics or ignore existing ones outside scope. Justify any suppression inline.
- Verify with tests and checks only, and add or update tests when behavior changes (`vp run react:test` for primitives). Don't start dev servers, Storybook, docs, or a browser; the user reviews visual changes.
- `vp run ready` runs a full check and build. Run Knip only for unused-code work.

## Skills and commits

- Before substantial work, run `vp exec intent list` and load the best match with `vp exec intent load <package>#<skill>`.
- Work on `main`. Use lowercase conventional commits with an imperative subject and a body for nontrivial changes. Keep hooks enabled and omit AI attribution.
