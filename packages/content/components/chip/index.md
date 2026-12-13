---
title: "Chip"
description: "A compact label with optional media, status and a remove button."
---

## Usage

Use a chip for an item such as a selected tag, file or workspace. Use a [Badge](/docs/components/badge) for standalone status.

```tsx
import {
  Chip,
  ChipLabel,
  ChipMedia,
  ChipRemove,
} from "@erbium/ui/components/chip";

<Chip radius="pill" variant="tag-blue">
  <ChipMedia>
    <img src={avatar} alt="" />
  </ChipMedia>
  <ChipLabel>{name}</ChipLabel>
  <ChipRemove
    aria-label={`Remove ${name}`}
    visibility="hover"
    onClick={remove}
  />
</Chip>;
```

## Parts

- `Chip` renders a span. Use `render` to compose a trigger. For a page with two actions, wrap the media and label in `ChipTrigger` and place `ChipRemove` alongside it. The page owner controls navigation, focus and closing.
- `ChipMedia` reserves a fixed square for an avatar, thumbnail or icon. `ChipIndicator` adds a dot. Supply an accessible name if the dot communicates status.
- `ChipLabel` uses [Truncate](/docs/components/truncate) to fade long labels and show their full text in a tooltip only when clipped. Set `variant="ellipsis"` for dots or `tooltip={false}` when a richer preview is available.
- `ChipRemove` is a button. Give it a specific accessible name. Its default visibility is `always`. With `visibility="hover"`, it retains its space and appears on hover or keyboard focus. Touch devices keep it visible.

## Sizing and appearance

Use `size="xs" | "sm" | "default" | "lg"` and `radius="rounded" | "pill"`. The default is rounded with the same raised surface as an outline button. Use `secondary` for a flat fill. Use Badge colors, `soft` or `subtle`. Chips fit their content up to 12rem or their container width. Override the limit with a `max-w-*` class. Only the label shrinks.
