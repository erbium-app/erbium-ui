---
title: "Hover Card"
description: "Preview linked content on hover."
---

## Usage

Use a visual preview to show sighted users the content behind a link.

**Import:** `@erbium/ui/components/hover-card`

## Usage

```tsx
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@erbium/ui/components/hover-card"
import {{ Button }} from "@erbium/ui/components/button"
```

```tsx
<HoverCard>
  <HoverCardTrigger render={<Button variant="link">Hover</Button>} />
  <HoverCardContent>
    Accessible components for building your next interface.
  </HoverCardContent>
</HoverCard>
```

## Composition

Use the following composition to build a `HoverCard`:

```text
HoverCard
├── HoverCardTrigger
└── HoverCardContent
```

## Interaction ownership

Keep preview content tied to the current trigger. Remounting a trigger while the card is closed should not start an opening transition. A hover card is a preview, so avoid adding focus traps or application overlay contexts.

The surface provides the shared compact panel gutter. Compose content inside that gutter without adding another padded wrapper.

## Portal container

`HoverCardContent` portals to the document body, which is hidden while another element is fullscreen. Pass that element as `container` to keep the card visible. A card opened inside a popover or dialog already follows it, so only the outermost one needs this.
