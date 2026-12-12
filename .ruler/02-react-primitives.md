# React primitives

- Follow Pagination or Slider in `packages/react/src`. Primitives own state, keyboard behavior, and value math; `packages/ui` wrappers own classes, `data-slot`, and skeleton hints.
- In `src/<name>/`, put server-safe math in `core.ts` and Base UI composition in `parts.tsx`. Reuse `src/internal`. For a feature with server-safe helpers and client parts, keep the namespace and hooks in `client.ts`. Re-export them by name alongside types and helpers from `index.ts`. Register the pair in `entries.json#facades` and follow the existing core, interaction, and server-render tests.
- Register entries in `entries.json`, source exports in `package.json#exports`, and built exports with types in `publishConfig.exports`. `test/manifest.test.ts` checks alignment.
- Import helpers, components, hooks and types from `@erbium-ui/react/<name>`. Implementation filenames stay private. The registry adds the dependency.
- Add a page under `packages/content/react/` (frontmatter, import, anatomy, API, link to the styled page), and link back from the styled page. Update `packages/content/react/index.md` (both tables), `packages/content/src/sections.json`, and `packages/react/README.md` (table and sections).
