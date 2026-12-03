---
title: "Table of Contents"
description: "Compose an inline outline, a desktop rail, or a mobile drawer from shared heading state."
---

**Import:** `@erbium/ui/components/table-of-contents`

## Anatomy

Pass ordered heading entries to `TableOfContentsRoot`. Each entry has an `id` matching its heading element, a `title`, and an optional `depth`. Render one or more navigation views under that root.

```tsx
import {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsRoot,
  TableOfContentsTitle,
  useTableOfContents,
} from "@erbium/ui/components/table-of-contents";

function ArticleContents() {
  const { items } = useTableOfContents();

  if (items.length === 0) return null;

  return (
    <TableOfContents>
      <TableOfContentsTitle>On this page</TableOfContentsTitle>
      <TableOfContentsList>
        {items.map(({ id, title, depth }) => (
          <TableOfContentsItem key={id} depth={depth}>
            <TableOfContentsLink targetId={id}>{title}</TableOfContentsLink>
          </TableOfContentsItem>
        ))}
      </TableOfContentsList>
    </TableOfContents>
  );
}

<TableOfContentsRoot items={headings}>
  <ArticleContents />
</TableOfContentsRoot>;
```

`TableOfContentsTitle` gives the navigation landmark its accessible name. When the title is rendered outside the landmark, give `TableOfContents` an explicit `aria-label` or `aria-labelledby`. Set `indent` on an item when your layout needs visual nesting.

## Compact navigation

Place `TableOfContentsRail` inside a `PopoverTrigger` to show ticks for the current outline. The rail is decorative, so label the trigger. Put the same navigation parts in `PopoverContent` or in a drawer, and choose the breakpoint and placement in your layout. Both views read the same `items` and `activeId` through `useTableOfContents`.

To mark each entry with its own line, render `TableOfContentsTick` inside a link or trigger. The tick is carved like a separator, and its lit edge takes the link's text colour, so it brightens on hover and when its entry is active.

When an overlay needs to close before a heading jump, pass `deferNavigation` to each link. Close the overlay in that callback and invoke the supplied navigation function after the overlay finishes closing and releases its scroll lock. The Overview and Streaming Chat examples include this wiring.

## Custom links and destinations

Use the Base UI `render` prop on `TableOfContentsLink` to supply your app's anchor or router link. The [headless custom link example](/docs/react/table-of-contents#custom-links) shows how to forward the anchor props. Use `TableOfContentsTrigger` with a root `onNavigate` handler for virtualized destinations.

## Streaming content

Use `useTableOfContentsHeadings` on the rendered response and pass the resulting entries to the root. Set `contentRoot` to the response and `scrollRoot` to the transcript viewport when it scrolls independently. The [headless primitive](/docs/react/table-of-contents) documents heading IDs, scroll tracking, and controlled state.
