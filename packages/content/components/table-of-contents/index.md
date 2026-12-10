---
title: "Table of Contents"
description: "Show a document's sections as a list or a rail of ticks, and mark the one being read."
---

**Import:** `@erbium/ui/components/table-of-contents`

A source supplies the entries, and the parts show them. Change the source to use the same parts for an article, a chat or an editor.

## Anatomy

```tsx
import {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsRoot,
  TableOfContentsTitle,
  useEntriesSource,
} from "@erbium/ui/components/table-of-contents";

const source = useEntriesSource(headings);

<TableOfContentsRoot source={source}>
  <TableOfContents>
    <TableOfContentsTitle>On this page</TableOfContentsTitle>
    <TableOfContentsList>
      {(entry) => (
        <TableOfContentsItem key={entry.id} entry={entry}>
          <TableOfContentsLink />
        </TableOfContentsItem>
      )}
    </TableOfContentsList>
  </TableOfContents>
</TableOfContentsRoot>;
```

`TableOfContentsRoot` renders nothing, so it can wrap a whole page. Views inside it share the entries and the current section.

`TableOfContentsTitle` names the navigation landmark. Without one, give `TableOfContents` an `aria-label`.

## Choose a source

| Where | Source |
| --- | --- |
| A documentation page with headings known at build time | `useEntriesSource(headings)` |
| The questions in a chat | `useEntriesSource(questions, { history: "none" })` |
| A streamed reply, or any rendered content | `useHeadingsSource(contentRef, { history: "none" })` |
| An editor | [`EditorTableOfContents`](/docs/editor/editor-table-of-contents), in place of `TableOfContentsRoot` |

`history: "none"` keeps jumps out of the URL and the browser's history. The [headless primitive](/docs/react/table-of-contents#sources) covers each source, its options, and how to write your own.

## Rail

A rail shows each entry as a tick, carved like a [Separator](/docs/components/separator). Ticks rise around the pointer, and a preview beside it names the entry. Nested entries have shorter ticks, and the current one is longer and brighter.

```tsx
<TableOfContents aria-label="On this page">
  <TableOfContentsRail>
    {(entry) => (
      <TableOfContentsItem key={entry.id} entry={entry}>
        <TableOfContentsLink>
          <TableOfContentsTick />
        </TableOfContentsLink>
      </TableOfContentsItem>
    )}
  </TableOfContentsRail>
  <TableOfContentsPreview />
</TableOfContents>
```

`TableOfContentsPreview` shows the entry's title and description. Pass a function of the entry to show something else, and `side` to place it. It opens on hover and keyboard focus, and describes an entry without being reachable itself. A rail needs a pointer to be precise, so use a drawer on phones.

## Popovers and drawers

Spread `useTableOfContentsOverlay()` on a Popover or Drawer to close it before the jump. The Popover and Drawer examples show the wiring.

## Links and buttons

`TableOfContentsLink` is an anchor, for entries with a URL. Use its Base UI `render` prop to [supply your router's link](/docs/react/table-of-contents#custom-links). `TableOfContentsTrigger` is a button, for entries without one, such as headings in an editor.
