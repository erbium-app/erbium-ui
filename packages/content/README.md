# Shared content

`@erbium/content` is the leaf package for documentation copy. It has no runtime or workspace dependencies.

```text
components/
  checkbox/
    index.md        # Component documentation
    playground.md   # Named variant title and explanation
    controlled.md
src/
  documents.ts      # Compiled Markdown entries
  markdown.ts       # Markdown bodies for Storybook
```

The docs site renders compiled Markdown with its normal renderer. Storybook receives the same Markdown bodies as component and story descriptions. React examples, controls and provider composition belong in `@erbium/showcase`; Markdown stays free of framework-specific JSX.

Variant frontmatter uses `title: "Display title"` and `story: ExportName`. Component frontmatter supplies `title` and `description`. The showcase generator reads variant titles from Markdown; preserve export names to keep Storybook IDs stable.

Edit copy here, then run `bun run registry` and `bun run showcase:check` from the workspace root. Portable registry stories embed the generated Markdown bodies so consumers do not need this package.

Component footer links live in `references/<component>.md` and appear at the end of the docs page, Storybook description, and portable registry copy. Credit the external libraries used by the component and its examples, distinguish example integrations from underlying primitives, and link to official documentation or the upstream README. Use version-specific documentation when the latest API differs from the installed package. Keep Base UI-only sections titled `Base UI documentation`; use `External documentation` when referencing other libraries.

## Installation

Every page of an installable item has an Installation section, with the command and the steps to copy the source by hand. The docs build it from `packages/ui/public/r`, so do not write one in `index.md`.

## Steps

Wrap a run of headings in step markers to number them. Each of the block's highest headings starts a step, and keeps its anchor and its place in the table of contents. Use it for instructions that are followed in order.

```md
<!-- ::start:steps -->

## Configure the registries

…

## Install a component

<!-- ::end:steps -->
```

## Release notes

The docs site builds the changelog from Git, so there is no list to maintain. The sidebar shows the version in `packages/react/package.json`.

- `feat`, `fix`, `perf`, and breaking (`!`) commits that change shipped source become entries, using the commit subject. Write subjects for people who use the library. Other types stay out.
- Each entry links the pages whose source files the commit changed.
- The sidebar dot marks at most six pages, those with the newest features or breaking changes, for up to seven calendar days in Australia/Sydney. A page only counts when the commit subject names it, as in `feat(toolbar): …` or `feat(ui): … the toolbar`. Fixes never add a dot.
- A registry change belongs to the version current at its commit. A change to a published package waits for the version that publishes it.

Add `changelog/<version>.md` to say how to upgrade. It is plain Markdown without frontmatter, shown above the version’s entries. The build fails when a version has a breaking change and no notes.
