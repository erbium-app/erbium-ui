---
title: Colors
description: "A Vitesse-inspired palette, expressed in OKLCH and named by purpose."
---

Erbium's theme uses OKLCH for color literals in both appearances, including borders, shadows, and translucent state overlays. Components use semantic tokens such as `background`, `foreground`, and `selection`, so the same component follows either theme.

## Why OKLCH

OKLCH describes a color through **lightness**, **chroma**, and **hue**: `oklch(L C H / alpha)`. Lightness runs from 0% to 100%, chroma describes color intensity, and hue is an angle around the color wheel. Unlike HSL, its lightness more closely follows perceived brightness: colors with the same lightness look more equally bright across hues. This makes it easier to adjust a surface's lightness or a status color's intensity without changing its hue. [oklch.fyi](https://oklch.fyi/) explains these channels with interactive examples.

Hex and RGB describe display channels; OKLCH gives us controls that are closer to how we design a palette. Converting the existing colors preserves their appearance and transparency, within numerical rounding. The notation alone does not improve contrast: foregrounds still need to be checked against the backgrounds they render on, including any transparency. This follows the role-based, measured approach in Jakub Krehel's [Better colors skill](https://skills.sh/jakubkrehel/skills/better-colors), also included in our [installation guide](/docs/installation#project-skills).

What sets Erbium's colors apart is **the palette and its semantic roles**, rather than the color notation. They are CSS variables mapped into Tailwind, following the shadcn theming convention.

## Why this palette

We adopted Vitesse because it gives the interface and its code examples a shared palette. Code blocks, diff views, and file views highlight with the Vitesse light and dark themes that ship with Pierre's [Highlights](https://diffs.com/docs#highlights). Code highlighting and interface colors therefore stay visually consistent across light and dark appearances, using warm neutral text, quiet backgrounds, and restrained syntax hues.

Erbium adapts that palette into semantic interface roles. Primary actions are neutral; purple distinguishes links, selection, and keyboard focus. Status colors describe feedback, while category and chart tokens retain separate meanings even when they share a color.

Light and dark are designed separately. Dark surfaces become lighter as they rise; light surfaces use subtle perimeters and shadows to distinguish their depth. Coss's styling guidance informs the combination of translucent edges and bottom shadows. Erbium's surface recipes add catchlights and interaction states to those colors. See [Surfaces](/docs/foundations/surfaces) for the rendered system.

The original Vitesse reference files retain their editor format. Erbium's theme expresses the adapted palette in OKLCH.

## What Erbium adds

Erbium adds tokens for a few more interface roles:

- **Links and selection:** `link`, `selection`, and `selection-foreground` style links and selected text independently of primary actions.
- **Feedback:** `success`, `warning`, and `info` join `error`, which replaces Shadcn's `destructive`. Each has a foreground color and a soft background pair for quieter feedback.
- **Categories:** `tag-*` colors distinguish labels without implying a status.
- **Code and loading:** `code`, `code-foreground`, and `code-highlight` style code blocks; `syntax-lightness-min` and `syntax-lightness-max` limit the lightness of syntax colors, so comments and punctuation keep their hue and stay readable; `skeleton` and `skeleton-highlight` style loading placeholders.
- **Overlays and cursors:** Dedicated colors style backdrops and cursor rendering.
- **Interaction:** `accent`, `accent-pressed`, and `accent-selected` paint hover, press, and selection on every surface.
- **Surfaces:** `surface-*` colors define layered backgrounds, edges, highlights, and shadows.

## Using the tokens

Use `bg-selection text-selection-foreground`, or `var(--selection)` in CSS, when styling components. Copy the CSS blocks below when editing your theme. Each OKLCH value uses its own color as a background, with contrasting text, without changing the copied code. Pair solid and soft backgrounds with their corresponding foregrounds. The blocks come directly from the shared theme files, preserving aliases and color mixes where they express a relationship.

## Interaction states

Three translucent tints mark interaction on any surface, in both themes. Surfaces apply them through their tint overlay, which keeps the face color; flat rows and items use them as backgrounds.

| State | Token | Use |
| --- | --- | --- |
| Hover and highlight | `accent` | Pointer hover, and the keyboard or pointer highlight in menus, lists, and options |
| Pressed and engaged | `accent-pressed` | `:active`, and persistent engagement: an open trigger, an expanded row, a pressed toggle, the current page, and the chosen item in menus, selects, comboboxes and cascaders |
| Selected | `accent-selected` | Chosen items: selected table rows, list items, tree items, and checked field cards |

An engaged or current element keeps `accent-pressed` while hovered, and so does the chosen item in a popup while highlighted. Checked choice controls use the solid `selection` color instead, and destructive items use `error-interactive`.

Keyboard focus uses `ring`. Surfaces turn their rim the ring color; other elements take a 2px ring outline, drawn inside with `focus-inset` for rows in lists and scroll areas that clip it. Text entry shows its caret instead. Slider thumbs and OTP slots keep their `focus-halo-strong` halo.

## Shared translucent roles

Repeated opacity treatments have dedicated tokens. Their color mixes live in `theme.css`, so components consume the role without choosing an opacity. The mixes preserve the previous Tailwind opacity values in both themes.

| Role | Token | Current treatment |
| --- | --- | --- |
| Footer background | `footer` | Muted at 50% |
| Focus halo for slider thumbs and OTP slots | `focus-halo-strong` | Ring at 50% |
| Destructive menu interaction | `error-interactive` | Error at 10% in light, 20% in dark |
| Value fill in a Control number row | `value-fill`, `value-fill-hover` | Foreground at 8% and 12% in light, 12% and 16% in dark |
| Keycap inside an inverted tooltip | `keycap-inverse` | Background at 20% in light, 10% in dark |

Use `bg-footer` for the footer role. Components never pick a colour per theme with `dark:`; `erbium-controls/no-theme-variant` rejects it in `packages/ui`, so a per-theme choice becomes a token here. Invalid controls take no token: their surface turns its rim `error` in both themes, and a surface whose invalid state lives on a child or its field adds `surface-invalid`. Sidebar footers retain their own background treatment.

Opacity modifiers remain appropriate for component-specific treatments: scrollbar thumb states, cursor trails, tooltip keycaps, attachment feedback, and slider selection. Repeated input opacity values span different roles (checkbox faces, popup search fields, chat bubbles, and questionnaire fields); they remain local rather than sharing a token solely because their numeric value matches. Text attenuation and isolated demonstration backgrounds also remain local.

## Switching palettes

Use the [Theme Change](/docs/foundations/theme-change) API to apply and animate the light and dark palettes.
