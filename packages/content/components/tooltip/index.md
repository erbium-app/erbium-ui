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

## Groups of triggers

`Toolbar` (and so the Block Editor's toolbars), `ToggleGroup`, `ButtonGroup`, `MessageActions`, the Video Player's control bar and the Lightbox's step indicator wrap their items in a `TooltipProvider`. The first tooltip waits 400ms, so a pointer crossing the group doesn't open one. The next ones open at once, without animating, while the pointer stays among the triggers. Wrap other rows of icon buttons in `TooltipProvider` with `delay={400}` to get the same behaviour.

## Interaction ownership

Keep tooltip content tied to hover or focus on its current trigger. Remounting a closed trigger should not animate the tooltip open. Tooltips do not take focus; keep actions and interactive content in a Popover instead.

## Portal container

`TooltipContent` portals to the document body, which is hidden while another element is fullscreen. Pass that element as `container` to keep the tooltip visible. A tooltip opened inside a popover or dialog already follows it, so only the outermost one needs this.
