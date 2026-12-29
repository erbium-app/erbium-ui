---
title: "Sub Item"
description: "Rows joined to the row they belong to by a line that bends into each one."
---

## Usage

Use it to show what a row contains without hiding it behind a disclosure: the issues under an issue, or the settings a search found on a page. It draws the line and sets the indent. The rows are your own.

**Import:** `@erbium/ui/components/sub-item`

```tsx
<MenuRow>Close button variants</MenuRow>
<SubItems aria-label="Under Close button variants">
  <SubItem render={<MenuRow />}>Default size</SubItem>
  <SubItem render={<MenuRow />}>Small size</SubItem>
</SubItems>
```

Place `SubItems` right after the parent's row, and name it after the parent with `aria-label` or `aria-labelledby`. The line shows the relation to the eye only.

## Composition

```text
SubItems
└── SubItem
    ├── SubItemConnector (drawn for you)
    ├── your row
    └── SubItems (for another level)
```

A `SubItem` takes a row in one of two ways:

- **As the row**: `render={<CommandItem />}` makes the row itself the sub-item, so its hover fill spans the line. Use it for lists of one level.
- **Around the row**: place the row inside, followed by that row's own `SubItems`. The line runs on past the nested rows to the next one.

`SubItems` is a `div` with `role="group"`, which a listbox and a menu may hold. In a list, pass `render={<ul />}` with `role={undefined}`, and `render={<li />}` to each `SubItem`.

## Hidden rows

The line ends at the last row that shows. CSS decides which one that is, so a search can hide rows with `hidden`, and rows can come and go, without counting them.

## Placement

Two custom properties on `SubItems` place the line. The defaults fit the rows of menus and command palettes, whose icon is 14px.

| Property | Description | Default |
| --- | --- | --- |
| `--sub-item-line` | How far in the line runs. Put it under the middle of the parent's icon. | `0.8125rem` |
| `--sub-item-indent` | Where a sub-item's content starts. Leave about 1rem after the line. | `1.875rem` |

The bend ends beside the row's first line, so a row can have a second one, such as an excerpt. The line follows the reading direction.

`Command` and `Sidebar` use it for their search results: see [results inside a page](/docs/components/command#results-inside-a-page) and [sidebar search](/docs/components/sidebar#search).
