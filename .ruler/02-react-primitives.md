# React primitives

- Follow Pagination or Slider in `packages/react/src`. Keep state, keyboard behavior, and value math there. Keep `packages/ui` wrappers focused on classes, `data-slot`, and skeleton hints.
- In `src/<name>/`, put server-safe math in `core.ts` and Base UI composition in `parts.tsx`. Reuse the helpers in `src/internal`. Export the parts namespace, hooks, types, and core from `index.ts`. Follow existing core, interaction, and server-render tests.
- Register client and server entries in `entries.json`, source exports in `package.json#exports`, and built exports with types in `publishConfig.exports`. `test/manifest.test.ts` checks alignment.
- In UI wrappers, import primitives from `@erbium-ui/react/<name>`. The registry adds the dependency.
- Add a primitive page under `packages/content/react/` with frontmatter, import, anatomy, API, and a link to the styled page. Update both tables in `packages/content/react/index.md`, the React section in `packages/content/src/sections.json`, and the table and sections in `packages/react/README.md`. Link back from the styled page.
