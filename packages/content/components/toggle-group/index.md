---
title: "Toggle Group"
description: "A group of buttons with selectable states."
---

## Usage

Group two-state buttons that can each be toggled on or off.

**Import:** `@erbium/ui/components/toggle-group`

## Usage

```tsx
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@erbium/ui/components/toggle-group";
```

```tsx
<ToggleGroup>
  <ToggleGroupItem value="a">A</ToggleGroupItem>
  <ToggleGroupItem value="b">B</ToggleGroupItem>
  <ToggleGroupItem value="c">C</ToggleGroupItem>
</ToggleGroup>
```

Items inherit the group’s `size` and use `default` when neither specifies one. Set `size` on an item to override the group, for example `size="icon-sm"` for a square icon beside text items in a `size="sm"` group. Text items use the button sizes `xs`, `sm`, `default`, and `lg`. For square icon items, use `icon-xs`, `icon-sm`, `icon`, or `icon-lg` and give each item an accessible label.

## Composition

Use the following composition to build a `ToggleGroup`:

```text
ToggleGroup
├── ToggleGroupItem
└── ToggleGroupItem
```

## Changelog

Changed the default `spacing` from `0` to `2` so toggle groups render with space between items by default. Use `spacing={0}` for connected items.

Use `multiple` to allow more than one selected item. Controlled values are arrays passed through `value` and updated with `onValueChange`.
