---
title: "Theme Change"
description: "Switch between light, dark, and system appearance with customizable transitions."
---

The examples change the appearance of this docs page and save the selected preference. Choose System to return to your device preference.

## Theme Toggle

Install the ready-to-use block in a project with the [Erbium styles and icons](/docs/installation) set up.

```sh
bunx shadcn add @erbium/theme-toggle
```

With the default component alias, import the installed block into your app shell.

```tsx
import { ThemeToggle } from "@/blocks/theme-toggle";

export function HeaderActions() {
  return <ThemeToggle />;
}
```

In this workspace, import it from `@erbium/ui/blocks/theme-toggle`. The button switches between light and dark with a circular reveal centered on the button for both pointer and keyboard activation. It saves the selected preference and uses the animated [Theme Icon](/docs/components/stateful-icon). Pass `transition` to configure the animation, duration, or easing. Use `aria-label` to localize the toggle's accessible name.

## Theme cards

Build a card picker by composing `Field`, `RadioGroup`, `FieldItem`, and `RadioGroupItem` with the bundled preview images from `@erbium/ui/lib/theme-previews`. This is an example composition you can copy; `ThemeToggle` stays a simple button.

## Setup in TanStack Start

In TanStack Start, add the shared script near the beginning of the root route's document body, before the routed content. Keep `suppressHydrationWarning` on `<html>` because the script applies the palette before React hydrates. The application stylesheet should import `@erbium/ui/globals.css`.

```tsx
import { themeScript } from "@erbium/ui/hooks/use-theme";
import {
  HeadContent,
  Outlet,
  ScriptOnce,
  Scripts,
} from "@tanstack/react-router";

function RootDocument() {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <ScriptOnce>{themeScript}</ScriptOnce>
        <Outlet />
        <Scripts />
      </body>
    </html>
  );
}
```

## Custom controls

Use `useTheme` from `@erbium/ui/hooks/use-theme` with your own button, menu, or settings form. The hook exposes the selected `theme` (`"light"`, `"dark"`, or `"system"`), the effective `resolvedTheme`, and `setTheme`. It applies the document's `.dark` class and saves the choice under `erbium-theme` in local storage. Both theme values are `null` during server rendering and the initial hydration render, so controls can use stable initial markup.

The presets are `fade`, `circle`, `wipe` (which follows the document direction), and `none`. The default transition takes 350 ms. Pass a `Keyframe[]` as `animation` to animate the new root snapshot with your own opacity or clip path, and use `duration` and `easing` to tune it. Clicking anywhere while the palette animates ends the animation, and clicking the `origin` element also activates it, so the user can switch straight back. The palette applies immediately when reduced motion is enabled, the browser lacks typed view transitions, or a router view transition is already active. A preference change that resolves to the current palette also applies immediately.

If your app already owns theme persistence, import `animateThemeChange` from `@erbium/ui/lib/change-theme` and pass a synchronous palette update. For a React state update, commit it synchronously inside the callback so the browser captures the new palette. Use `changeTheme` from the same module for a scoped preview that should switch palettes without a document-wide reveal.
