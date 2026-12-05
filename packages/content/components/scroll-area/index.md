---
title: "Scroll Area"
description: "A scroll container with styled scrollbars."
---

## Usage

Preserve native scrolling while applying custom styling across browsers.

**Import:** `@erbium/ui/components/scroll-area`

## Usage

```tsx
import { ScrollArea, ScrollBar } from "@erbium/ui/components/scroll-area";
```

```tsx
<ScrollArea className="h-50 w-87.5 rounded-xl border surface-panel p-4">
  Your scrollable content here.
</ScrollArea>
```

## Composition

Use the following composition to build a `ScrollArea`:

```text
ScrollArea
└── ScrollBar
```

## Scroll restoration

Under TanStack Router with `scrollRestoration`, Router restores the viewport's scroll position per history entry. It finds the viewport by its place in the page, which shifts when the layout changes and can match another page's scroller. Pass `scrollRestorationId` to name it instead:

```tsx
<ScrollArea scrollRestorationId="release-notes">{/* … */}</ScrollArea>
```
