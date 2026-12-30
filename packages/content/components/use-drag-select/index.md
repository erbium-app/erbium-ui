---
title: "Use Drag Select"
description: "Select neighboring items with a pointer drag."
---

## Usage

`useDragSelect` selects or clears neighboring items in one gesture: press an item and drag across the others. Use it for lists and grids that keep their own selection.

**Import:** `@erbium/ui/hooks/use-drag-select`

```tsx
import { useDragSelect } from "@erbium/ui/hooks/use-drag-select";

const [selected, setSelected] = useState<string[]>([]);

const dragSelect = useDragSelect({
  getSelection: () => selected,
  resolve(target) {
    const index = target.closest("tr")?.sectionRowIndex ?? -1;
    const row = rows[index];

    return row ? { index, selected: selected.includes(row.id) } : null;
  },
  selectRange({ start, end, selected: select }, initial) {
    const range = new Set(rows.slice(start, end + 1).map((row) => row.id));
    const others = initial.filter((id) => !range.has(id));

    setSelected(select ? [...others, ...range] : others);
  },
});

<TableBody {...dragSelect}>{/* rows */}</TableBody>;
```

[`CheckboxGroup`](/docs/components/checkbox) and the [data table](/docs/blocks/data-table), as a table or a list, already select by dragging, so they do not need the hook.

## Options

- `resolve(target, container)` finds the item under the pointer. Return its `index` and whether it is `selected`, or `null` when it cannot be selected.
- `getSelection(container)` returns the selection as the drag starts, in any form.
- `selectRange({ start, end, selected }, initial, container)` applies `selected` to every item from `start` to `end`, both included, over the `initial` selection from `getSelection`. Building on `initial` restores the items a drag backs out of. Skip items that cannot be selected. It runs each time the pointer reaches another item.
- `handle` is a selector for where a drag can start, such as the checkboxes, so the rest of the item can be clicked and its text selected. Left out, a drag starts anywhere on an item.

The item the drag starts on decides the direction: starting on a clear item selects the range, and starting on a selected one clears it.

## Handlers

Spread the returned handlers on the element that contains the items. If it has pointer or click handlers of its own, combine them with `mergeProps` from `@base-ui/react/merge-props`.

A press without a drag stays an ordinary click. A drag never starts on a link, a field, or a button other than a `Checkbox`.

## Accessibility

Dragging is a shortcut for a mouse or pen. It does not start from touch, so a finger still scrolls, and it has no keyboard equivalent. Give every item a control of its own, such as a [Checkbox](/docs/components/checkbox).
