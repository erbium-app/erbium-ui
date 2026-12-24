---
title: "Theming"
description: "Change the colors, fonts, sizes and icons of Erbium UI in a React Native app."
---

The theme is CSS in `src/styles/`, read by Uniwind when Metro bundles. The files come from the same source as the web theme, so both platforms share token names such as `bg-background`, `text-muted-foreground`, `surface-panel` and `gap-related`.

## Change a color

Set the variables after the theme, in `src/styles/globals.css`. Give each one a value for both themes:

```css
@import "tailwindcss";
@import "uniwind";
@import "./erbium.css";

@source "../";

@layer theme {
  :root {
    @variant light {
      --color-primary: #0f766e;
    }

    @variant dark {
      --color-primary: #2dd4bf;
    }
  }
}
```

Write plain colors. React Native has no `color-mix()`, so values that the web mixes in the browser are already computed in these files. Some tokens derived from a color, such as the borders of a filled button, are separate variables in `surfaces.css`.

## Light and dark

The theme follows the system. To let people choose, call Uniwind:

```tsx
import { Uniwind } from "uniwind";

Uniwind.setTheme("dark");
Uniwind.setTheme("system");
```

Your choice is not stored. Save it yourself and set it when the app starts.

## Fonts

Each weight is its own family in React Native: `font-sans`, `font-sans-medium`, `font-sans-semibold`, `font-sans-bold`, `font-heading`, `font-mono` and `font-mono-medium`. The files include Latin and Arabic. To use your own, load them with `useFonts` and point the variables at their names:

```css
@theme {
  --font-sans: "Inter-Regular";
  --font-sans-medium: "Inter-Medium";
  --font-sans-semibold: "Inter-SemiBold";
}
```

## Icons

[Icon](/docs/native/components/icon) draws the Erbium set. To add your own, put SVG files in `src/icons` and use their file names. A file named like an Erbium icon replaces it everywhere.

## Classes that do nothing

Uniwind ignores classes React Native cannot express, without a warning. In your own components avoid `hover:`, `group-*`, `has-*`, `space-*`, `divide-*`, `grid` and child selectors. Use `gap-*` between children, `active:` for a press, and `data-checked:` or `data-disabled:` for the state of a part.

## Right to left

Use logical classes, such as `ps-4`, `me-2` and `text-start`. React Native mirrors the layout when the device uses a right-to-left language and the app supports it. [Direction](/docs/native/components/direction) sets the direction of one part of a screen.
