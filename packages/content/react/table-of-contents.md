---
title: "Table of Contents"
description: "Link to a document's sections and track the one being read."
---

**Import:** `@erbium-ui/react/table-of-contents`

Use the [styled Table of Contents](/docs/components/table-of-contents) for a list of links or a rail of ticks.

A source says which entries there are, where each one is on the page, and how to go to it. `Root` takes a source, and every other part reads from `Root`, so the same parts work for an article, a chat and an editor.

## Anatomy

```tsx
import {
  TableOfContents as Toc,
  useEntriesSource,
} from "@erbium-ui/react/table-of-contents";

const source = useEntriesSource(headings);

<Toc.Root source={source}>
  <Toc.Nav>
    <Toc.Title>On this page</Toc.Title>
    <Toc.List>
      {(entry) => (
        <Toc.Item key={entry.id} entry={entry}>
          <Toc.Link />
        </Toc.Item>
      )}
    </Toc.List>
  </Toc.Nav>
</Toc.Root>;
```

## Sources

| Source | Use it for |
| --- | --- |
| `useEntriesSource(entries, options)` | Entries the app already has, such as headings collected at build time or the questions in a chat. They render on the server. |
| `useHeadingsSource(content, options)` | Headings read from the page, including ones that arrive while a reply streams. Entries appear after hydration. |
| `useEditorHeadingsSource(editor)` | Headings in a Tiptap document, from [`@erbium-ui/react/editor`](/docs/react/editor#editortableofcontents). |

An entry has a unique `id` and a `title`, and may have a `depth` (the heading level) and a `description` for previews. Keep entries in document order.

`useEntriesSource` finds each entry by its element `id`. Pass `getElement` to find it another way. The entries array can be new on every render.

`useHeadingsSource` takes a ref to the element that holds the headings, or the element itself when it mounts later. `selector` chooses which headings to list. It gives a heading without an `id` one based on its position, so use it for content that only grows at its end, or give headings their own IDs. The first paragraph under a heading becomes its `description`.

Both take `history`, which says what a jump does to the URL: `push` (the default) adds the fragment as a history step, `replace` swaps the current one, and `none` leaves the URL alone. Use `none` in a chat or a preview.

### Your own source

A source is four functions. Write one when entries live somewhere else, such as a virtualized list whose rows may not be mounted.

```tsx
import { createEntriesStore } from "@erbium-ui/react/table-of-contents";
import type { TableOfContentsSource } from "@erbium-ui/react/table-of-contents";

const createTranscriptSource = (
  transcript: Transcript
): TableOfContentsSource => ({
  // `getSnapshot` and `subscribe`. Publishing equal entries changes nothing.
  ...createEntriesStore((publish) => {
    publish(transcript.questions());

    return transcript.onChange(() => publish(transcript.questions()));
  }),
  getElement: (id) => transcript.rowElement(id),
  navigate: (id, { instant }) => transcript.scrollToRow(id, { instant }),
});
```

Keep the source stable between renders, for example with `useMemo`. `getElement` returns `null` for an entry that is not mounted. When every mounted entry is still below the reading line, the one before them is current.

## API

| Part | Behavior |
| --- | --- |
| `Root` | Shares a `source` with every view inside it. `onActiveIdChange(id, details)` reports the current entry, and `activeId` controls it. Renders nothing. |
| `Nav` | Renders a navigation landmark. Supports explicit `aria-label` or `aria-labelledby`. |
| `Title` | Renders an `h2` and labels its enclosing navigation landmark. Use `render` to change the heading level. |
| `List` | Renders an ordered list. Its children function receives each entry and its index. |
| `Item` | Renders a list item for its `entry`. Exposes `data-active`, `data-level` and the `--table-of-contents-level` property for indentation. |
| `Link` | Renders a fragment link to the item's entry, showing its title unless it has children. Use it for entries with a URL. |
| `Trigger` | Renders a button that goes to the item's entry. Use it for entries without a URL, such as headings in an editor. |

`Link` and `Trigger` expose `data-active` and `aria-current="location"` while their entry is current, and call `onNavigate(id, details)` before a jump. Call `details.cancel()` to stop it.

Levels start at 0 and nest one step at a time, so an `h4` directly under an `h2` is at level 1.

`useTableOfContents()` returns `{ activeId, entries, navigate }` from the nearest root. `useTableOfContentsItem()` returns `{ active, entry, level }` inside an item.

## Tracking

The current entry is the last one to pass the reading line at the top of whatever scrolls it, accounting for CSS scroll padding and scroll margin. The scroll container is found for you. At the end of the content, the last entry on screen becomes current. Only the reader's scrolling moves the root on or off the end, so content that grows under a still reader, such as a streaming reply, keeps the current entry.

A chosen entry stays current until the reader scrolls, even when it is too close to the end to reach the top. Pointer activation scrolls in 200 ms and yields to manual input. Keyboard activation and reduced motion jump instantly.

## In a popover or drawer

An open overlay can lock page scrolling and returns focus to its trigger, which would undo a jump made before it closes. `useTableOfContentsOverlay()` closes it first. Spread `rootProps` on the overlay's root and `popupProps` on its popup, and pass `onNavigate` to each link.

```tsx
const ContentsPopover = () => {
  const { onNavigate, popupProps, rootProps } = useTableOfContentsOverlay();

  return (
    <Popover.Root {...rootProps}>
      <Popover.Trigger>On this page</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup {...popupProps}>
            <Toc.List>
              {(entry) => (
                <Toc.Item key={entry.id} entry={entry}>
                  <Toc.Link onNavigate={onNavigate} />
                </Toc.Item>
              )}
            </Toc.List>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
};
```

## Custom links

Use the Base UI `render` prop to supply your app’s anchor or router link. Pass the provided props to the rendered anchor, including its ref, click handler, and accessibility attributes. A renderer that requires a route prop can map the generated fragment to that prop.

```tsx
<Toc.Link
  render={({ href, ...anchorProps }) => (
    <AppLink {...anchorProps} to={href ?? ""} />
  )}
/>
```

The default `href` is the entry's encoded fragment. You can supply an explicit `href` when your app needs a full URL. The link must point to the current document and the entry's fragment for the table of contents to make the jump. Other destinations and modified clicks follow the link’s normal behavior.
