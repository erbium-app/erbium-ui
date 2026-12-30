---
title: "Table"
description: "Display data in rows and columns."
---

Display tabular data in a responsive layout.

**Import:** `@erbium/ui/components/table`

## Usage

```tsx
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@erbium/ui/components/table";
```

```tsx
<Table>
  <TableCaption>A list of your recent invoices.</TableCaption>
  <TableHeader>
    <TableRow>
      <TableHead className="w-25">Invoice</TableHead>
      <TableHead>Status</TableHead>
      <TableHead>Method</TableHead>
      <TableHead className="text-end">Amount</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell className="font-medium">INV001</TableCell>
      <TableCell>Paid</TableCell>
      <TableCell>Credit Card</TableCell>
      <TableCell className="text-end">$250.00</TableCell>
    </TableRow>
  </TableBody>
</Table>
```

## Composition

Use the following composition to build a `Table`:

```text
Table
├── TableCaption
├── TableHeader
│   └── TableRow
│       ├── TableHead
│       ├── TableHead
│       ├── TableHead
│       └── TableHead
├── TableBody
│   ├── TableRow
│   │   ├── TableCell
│   │   ├── TableCell
│   │   ├── TableCell
│   │   └── TableCell
│   └── TableRow
│       ├── TableCell
│       ├── TableCell
│       ├── TableCell
│       └── TableCell
└── TableFooter
```

## Scrolling

A table wider than its container scrolls sideways. Give `viewportClassName` a height, such as `max-h-96`, to scroll the rows too, and add `table-head-sticky` to each `TableHead` to keep the header in view.

## Which table to use

`Table` renders markup only, so write its rows directly for content you already hold. Use a [Data Table](/docs/blocks/data-table) when readers sort, filter, select or page the rows, or when they come from a server. It draws the same markup, or a list. For a table engine of your own, `useTable` comes from [`@tanstack/react-table`](https://tanstack.com/table/latest).
