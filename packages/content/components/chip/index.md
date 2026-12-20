---
title: "Chip"
description: "An object people can open or remove, such as a file, page or selected value."
---

## Usage

For a read-only status, count or category, use a [Badge](/docs/components/badge).

```tsx
import {
  Chip,
  ChipLabel,
  ChipMedia,
  ChipRemove,
} from "@erbium/ui/components/chip";

<Chip>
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
- `ChipMedia` reserves a fixed square for an avatar, thumbnail or icon. `ChipIndicator` adds a dot, such as for unsaved changes. Give the dot an accessible name.
- `ChipLabel` uses [Truncate](/docs/components/truncate) to fade long labels and show their full text in a tooltip only when clipped. Set `variant="ellipsis"` for dots or `tooltip={false}` when a richer preview is available.
- `ChipRemove` is a button with a tooltip. Set `label` to the word for the surface, such as `label="Close"`; it defaults to "Remove". The chip's label describes the button, or pass a specific `aria-label`. With `visibility="hover"`, it appears over the end of the chip on hover or keyboard focus, and the label fades out before it. Set `revealed` on the `Chip` to keep it shown. Touch devices keep it visible, as with the default `always`.

## Sizing and appearance

Use `size="xs" | "sm" | "default" | "lg"`. Chips are always rounded; only badges are pills. The default has the same raised surface as an outline button. Use `secondary` for a flat fill, a tag colour, `soft` or `subtle`. Chips fit their content up to 12rem or their container width. Override the limit with a `max-w-*` class. Only the label shrinks.
