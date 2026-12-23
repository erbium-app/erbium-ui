# @erbium-ui/icons

A Vite plugin that serves SVG files as one typed sprite, and the icon set of [Erbium UI](https://ui.erbium.app/docs/foundations/icons).

```sh
npm install @erbium-ui/icons
```

```ts
// vite.config.ts
import { icons } from "@erbium-ui/icons/vite";

export default defineConfig({
  plugins: [icons()],
});
```

Copy your own SVG files into `src/icons`, named like `rocket-01.svg`. In `src/icons/ui`, artwork in one color takes the color of the text around it. In any other folder, such as `src/icons/brands`, it stays as drawn. A file with the name of an Erbium icon replaces it. In a monorepo, apps also get the icons in `src/icons` of the package that has their Erbium components.

| Option | Default |  |
| --- | --- | --- |
| `dir` | `"src/icons"` | The folder with your SVG files, relative to the Vite root. |
| `base` | `true` | Whether to include the Erbium set. |

Erbium's `Icon` component draws from it by name. Without the component, point a `<use>` at an icon:

```tsx
import { iconHref } from "@erbium-ui/icons";

<svg width={16} height={16} aria-hidden>
  <use href={iconHref("search-01")} />
</svg>;
```

Do not copy this package into your repository. A copy keeps its old names while the components move on.

## Exports

- `@erbium-ui/icons`: `iconHref(name)`, `iconSymbolId(name)`, `iconNames`, and the `IconName` and `ErbiumIconName` types. The plugin replaces this module so that it covers your icons and points at the sprite file. Without the plugin, `iconHref` points at a sprite in the page, which Erbium's `IconSprite` mounts.
- `@erbium-ui/icons/vite`: the plugin.
- `@erbium-ui/icons/symbols`: `iconSymbols`, the markup of every icon by name. It is the whole set as text, so import it only where a sprite file cannot reach.
- `@erbium-ui/icons/sprite.svg`: the Erbium set as a file.

## The Erbium set

Artwork is in `svg/`, which follows the same rules as `src/icons`. Names are unique across its folders.

- `ui`: interface icons from Hugeicons, and model provider marks from LobeHub. Strokes on a 24px grid that follow `currentColor` and `--icon-stroke-width` (default `1.5`).
- `files`: file types, languages and tools from Pierre. Filled shapes.

After a change, run `vp run icons:generate` from the workspace root and commit the output. `vp run icons:check` fails when it is stale. Each mark has one name. An added icon needs a patch version while the package is below 1.0; removing or renaming one needs a minor version.

See `NOTICE.md`, `LICENSE.pierre.md`, `LICENSE.hugeicons.md` and `LICENSE.lobe.md` for provenance and redistribution terms.
