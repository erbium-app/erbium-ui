---
title: "Tooltip"
description: "Brief help shown on hover or focus."
---

## Usage

Show a popup related to an element when it receives keyboard focus or pointer hover.

**Import:** `@erbium/ui/components/tooltip`

## Usage

```tsx
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@erbium/ui/components/tooltip"
import {{ Button }} from "@erbium/ui/components/button"
```

```tsx
<Tooltip>
  <TooltipTrigger render={<Button variant="outline">Hover</Button>} />
  <TooltipContent>
    <p>Add to library</p>
  </TooltipContent>
</Tooltip>
```

## Composition

Use the following composition to build a `Tooltip`:

```text
Tooltip
├── TooltipTrigger
└── TooltipContent
```

Use `TooltipCard` in place of `TooltipContent` for a title and a line or two of description. It has the surface popovers use. For content the pointer can reach, use [Hover Card](/docs/components/hover-card).

## Shared tooltip

To show one tooltip for several triggers, create a handle with `createTooltipHandle`, pass it to the `Tooltip` and to each trigger, and give each trigger a `payload`. The tooltip's children may then be a function of the payload.

## Setup

Mount one `TooltipProvider` at the root of your application, next to your other providers:

```tsx
<TooltipProvider>
  <App />
</TooltipProvider>
```

The provider shares one open delay among every tooltip below it. The first tooltip waits 400ms, so a pointer crossing the page doesn't open one. While one is open, or just closed, the next opens at once and skips its animation, wherever it is on the page. That is what makes a row of icon buttons, such as a `Toolbar`, `ToggleGroup`, `ButtonGroup`, a message's actions or the Video Player's controls, feel fast.

- **Mount it once.** Components don't add their own, so a second provider starts a separate group and a pointer moving between the two waits again.
- **Without it,** each tooltip waits Base UI's own delay and never opens a neighbour early.
- **Instant regions.** Pass `delay={0}` to a nested provider for an area whose tooltips should always open at once. The sidebar does this for its collapsed rail.

## Interaction ownership

Keep tooltip content tied to hover or focus on its current trigger. Remounting a closed trigger should not animate the tooltip open. Tooltips do not take focus; keep actions and interactive content in a Popover instead.

## Portal container

`TooltipContent` portals to the document body, which is hidden while another element is fullscreen. Pass that element as `container` to keep the tooltip visible. A tooltip opened inside a popover or dialog already follows it, so only the outermost one needs this.
