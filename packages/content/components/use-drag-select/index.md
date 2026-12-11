---
title: "Use Drag Select"
description: "Select neighboring items with a pointer drag."
---

## Usage

`useDragSelect` selects or clears neighboring items in one gesture: press an item and drag across the others. Use it for tables, lists, and grids that keep their own selection.

**Import:** `@erbium/ui/hooks/use-drag-select`

```tsx
import { useDragSelect } from "@erbium/ui/hooks/use-drag-select";

const dragSelect = useDragSelect({
  resolve(target) {
    const index = target.closest("tr")?.sectionRowIndex ?? -1;
    const row = rows[index];

    return row ? { index, selected: row.getIsSelected() } : null;
  },
  selectRange(start, end, selected) {
    for (const row of rows.slice(start, end + 1)) {
      row.toggleSelected(selected);
    }
  },
});

<TableBody {...dragSelect}>{/* rows */}</TableBody>;
```

[`CheckboxGroup`](/docs/components/checkbox) already selects by dragging, so it does not need the hook.

## Options

- `resolve(target, container)` finds the item under the pointer. Return its `index` and whether it is `selected`, or `null` when it cannot be selected.
- `selectRange(start, end, selected, container)` applies `selected` to every item from `start` to `end`, both included. Skip items that cannot be selected. It runs each time the pointer reaches another item.

The item the drag starts on decides the direction: starting on a clear item selects the range, and starting on a selected one clears it.

## Handlers

Spread the returned handlers on the element that contains the items. If it has pointer or click handlers of its own, combine them with `mergeProps` from `@base-ui/react/merge-props`.

A press without a drag stays an ordinary click. A drag never starts on a link, a field, or a button other than a `Checkbox`.

## Accessibility

Dragging is a shortcut for a mouse or pen. It does not start from touch, so a finger still scrolls, and it has no keyboard equivalent. Give every item a control of its own, such as a [Checkbox](/docs/components/checkbox).
