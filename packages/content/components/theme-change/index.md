---
title: "Theme Change"
description: "Switch between light, dark, and system appearance with customizable transitions."
---

The examples change the appearance of this docs page and save the selected preference. Choose System to return to your device preference.

## Setup in TanStack Start

Use `useTheme` from `@erbium/ui/hooks/use-theme` with your own button, menu, or settings form. The hook exposes the selected `theme` (`"light"`, `"dark"`, or `"system"`), the effective `resolvedTheme`, and `setTheme`. It applies the document's `.dark` class and saves the choice under `erbium-theme` in local storage. Both theme values are `null` during server rendering and the initial hydration render, so controls can use stable initial markup.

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

A control can request a reveal from the center of the activating button. Use [Stateful Icon](/docs/components/stateful-icon) for a changing glyph.

```tsx
import { Button } from "@erbium/ui/components/button";
import { useTheme } from "@erbium/ui/hooks/use-theme";

function DarkThemeButton() {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  return (
    <Button
      aria-pressed={dark}
      onClick={(event) => {
        void setTheme(dark ? "light" : "dark", {
          animation: "circle",
          origin: event.currentTarget,
        });
      }}
    >
      Dark theme
    </Button>
  );
}
```

The presets are `fade`, `circle`, `wipe` (which follows the document direction), and `none`. The default transition takes 900 ms. Pass a `Keyframe[]` as `animation` to animate the new root snapshot with your own opacity or clip path, and use `duration` and `easing` to tune it. The palette applies immediately when reduced motion is enabled, the browser lacks typed view transitions, or a router view transition is already active. A preference change that resolves to the current palette also applies immediately.

If your app already owns theme persistence, import `animateThemeChange` from `@erbium/ui/lib/change-theme` and pass a synchronous palette update. For a React state update, commit it synchronously inside the callback so the browser captures the new palette. Use `changeTheme` from the same module for a scoped preview that should switch palettes without a document-wide reveal.
