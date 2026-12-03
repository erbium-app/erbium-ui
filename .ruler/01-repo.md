# Repository

- Bun workspaces with Vite+. Shared styles and components live in `packages/ui`, published headless primitives in `packages/react`, and app-specific composition in `apps/` (website, Storybook, docs).
- Reuse shared primitives, follow shadcn patterns, and preserve RTL. Only the `packages/react` build may emit `"use client"` for client entries.

## Tooling and checks

- Use `vp install/add/remove` for dependencies, `vp run` for scripts, `vp exec` for local binaries, `vp dlx` for one-off packages, and `vpx` for TypeScript scripts. Vite+ docs live in `node_modules/vite-plus/docs`.
- Use `vp test` with imports from `vite-plus/test` and `vp pack` for libraries and the CLI. Use Vite+'s bundled tools and keep existing Ultracite configs.
- Check edited files with `vp check <files>`, CSS with `vp exec stylelint <files>`, and Markdown, JSON, or YAML with `vp fmt --check <files>`. For types only, use `vp check --no-fmt --no-lint`. Check importers when changing an exported API.
- Leave existing diagnostics outside scope and avoid adding new ones. Justify any suppression inline.
- Use `vp run react:test` for primitive tests. Verify UI in Storybook or the docs. Use `vp run ready` for a check and build, and run Knip only for unused-code work.

## Skills and commits

- Before substantial work, run `vp exec intent list` from the root and load the most specific match with `vp exec intent load <package>#<skill>`.
- Work on `main`. Use lowercase conventional commits with an imperative subject and a body explaining nontrivial changes. Keep hooks enabled and omit AI attribution.
