# React primitives

- Follow Pagination or Slider in `packages/react/src`. Primitives own state, keyboard behavior, and value math; `packages/ui` wrappers own classes, `data-slot`, and skeleton hints.
- In `src/<name>/`, put server-safe math in `core.ts` and Base UI composition in `parts.tsx`. Reuse `src/internal`. Export the parts namespace, hooks, types, and core from `index.ts`, and follow the existing core, interaction, and server-render tests.
- Register entries in `entries.json`, source exports in `package.json#exports`, and built exports with types in `publishConfig.exports`. `test/manifest.test.ts` checks alignment.
- Wrappers import from `@erbium-ui/react/<name>`; the registry adds the dependency.
- Add a page under `packages/content/react/` (frontmatter, import, anatomy, API, link to the styled page), and link back from the styled page. Update `packages/content/react/index.md` (both tables), `packages/content/src/sections.json`, and `packages/react/README.md` (table and sections).
