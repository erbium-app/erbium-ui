---
title: Icons
description: One sprite for every icon, with the Erbium set and your own SVG files in it.
---

Every component draws icons with `Icon`, by name:

```tsx
import { Icon } from "@/components/ui/icon";

<Icon name="search-01" />;
```

The icons come from [`@erbium-ui/icons`](https://github.com/erbium-app/erbium-ui/tree/main/packages/icons), which the [CLI](/docs/cli) installs with the components and keeps at the version they need. Its interface icons are from [Hugeicons](https://hugeicons.com) and its file-type icons from Pierre.

## Set up with Vite

Add the plugin to the app's `vite.config.ts`. There is nothing to mount.

```ts
import { icons } from "@erbium-ui/icons/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [icons(), react()],
});
```

The plugin serves all icons as one SVG file with a hashed name. Pages and scripts carry only its URL. A browser downloads it once and can keep it until an icon changes. Hosts that cache Vite's hashed assets forever, as most do, need no setting for it.

Serve the app's assets from its own origin: browsers do not draw icons from a sprite on another one, such as a CDN domain. Do not preload the file, because browsers fetch it separately and would download it twice.

In a monorepo, add the plugin and `@erbium-ui/icons` to each app. In Storybook, add it to the plugins in `viteFinal`.

## Add your own icons

Copy SVG files into one of two folders. They come with `Icon`, and there is nothing to configure or run:

```files
src/icons/
  ui/       interface icons, which take the color of the text
  brands/   logos and artwork, which stay as drawn
```

`src/icons/ui/rocket-01.svg` is now `<Icon name="rocket-01" />`. The name is typed, and a running dev server picks the file up at once.

Name files in lowercase words joined by hyphens. The build stops on any other name and tells you the right one.

- **In `ui`**, artwork in one color follows the text, whatever color the file has. On a 24px grid, `--icon-stroke-width` also applies, with the file's own width as the default. Artwork in several colors stays as drawn.
- **In any other folder**, artwork stays as drawn. Add folders beside `brands` to sort your files; names are unique across all of them.
- **In a monorepo**, icons for every app go in `src/icons` of the package with the Erbium components. Each app that depends on it gets them, and can add its own in its own `src/icons`.

The plugin writes the names to `src/icons.gen.d.ts`. Commit it, so type checks work before the first build. To keep the files elsewhere, pass the folder: `icons({ dir: "assets/icons" })`.

[Iconify](https://icon-sets.iconify.design) has most open source sets as SVG files, including the rest of Hugeicons:

```sh
curl -o src/icons/ui/rocket-01.svg https://api.iconify.design/hugeicons/rocket-01.svg
```

You do not need `@hugeicons/react`, `lucide-react` or a similar package. Such components do work as children, but each one adds its artwork to your scripts.

## Replace an icon

A file with the name of an Erbium icon replaces it in every component. `src/icons/ui/x.svg` changes the close button of dialogs, sheets, toasts and chips at once. The set has one name for each mark, so one file is enough.

To draw everything in another style, replace the icons your components use, and leave the Erbium set for the rest. `icons({ base: false })` drops the set. Type checks then fail wherever an installed component uses an icon you do not have.

## Set up without Vite

Other bundlers cannot run the plugin. Mount `IconSprite` once in the application shell, outside scrolling and hidden panels:

```sh
bunx shadcn@latest add @erbium/icon-sprite
```

```tsx
import { IconSprite } from "@/components/ui/icon-sprite";

<IconSprite />;
```

It puts the whole set in the page, about 30 KB compressed, and has only the Erbium icons.

## Icons do not appear

- **In a Vite app**, check that the plugin is in the config of the app itself, not of the package with the components.
- **Without Vite**, check that `IconSprite` is mounted.
- **With assets on another domain**, serve them from the app's own.
