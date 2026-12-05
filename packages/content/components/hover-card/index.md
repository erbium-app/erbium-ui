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
  createHoverCardHandle,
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

## Shared cards

Several triggers can share one card, as the rows of a [sidebar](/docs/components/sidebar) do. Give the card and each trigger the same handle from `createHoverCardHandle()`, and each trigger a `payload`. The card's children can be a function of the payload of the trigger that opened it. Once the card shows, moving to another trigger moves it there at once. While the pointer rests on the active trigger or heads into the card, the other triggers stop taking it, as a submenu's siblings do, so crossing one on the way into the card keeps the card where it is. Once the pointer turns away from the card, they take it again. Pressing inside the card keeps it open, since the card takes focus. The handle also opens and closes the card.

```tsx
const preview = createHoverCardHandle<{ title: string }>()

<HoverCardTrigger handle={preview} payload={{ title: "Docs" }} render={<a href="/docs" />}>
  Docs
</HoverCardTrigger>

<HoverCard handle={preview}>
  {({ payload }) => <HoverCardContent>{payload?.title}</HoverCardContent>}
</HoverCard>
```

`anchor` on `HoverCardContent` places the card against another element, or against a rectangle you compute, instead of the trigger.

## Interaction ownership

Keep preview content tied to the current trigger. Remounting a trigger while the card is closed should not start an opening transition. A hover card is a preview, so avoid adding focus traps or application overlay contexts.

The surface provides the shared compact panel gutter. Compose content inside that gutter without adding another padded wrapper.

## Portal container

`HoverCardContent` portals to the document body, which is hidden while another element is fullscreen. Pass that element as `container` to keep the card visible. A card opened inside a popover or dialog already follows it, so only the outermost one needs this.
