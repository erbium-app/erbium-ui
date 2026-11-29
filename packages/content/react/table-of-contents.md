---
title: "Table of Contents"
description: "Link to document headings and track the current section as the reader scrolls."
---

**Import:** `@erbium-ui/react/table-of-contents`

Use the [styled Table of Contents](/docs/components/table-of-contents) for a compact list, desktop rail, or mobile drawer.

## Anatomy

```tsx
import { TableOfContents as Toc } from "@erbium-ui/react/table-of-contents";

<Toc.Root items={headings}>
  <Toc.Nav>
    <Toc.Title>On this page</Toc.Title>
    <Toc.List>
      {headings.map(({ id, title, depth }) => (
        <Toc.Item key={id} depth={depth}>
          <Toc.Link targetId={id}>{title}</Toc.Link>
        </Toc.Item>
      ))}
    </Toc.List>
  </Toc.Nav>
</Toc.Root>;
```

Supply unique, nonempty heading IDs in document order. Links render fragment URLs on the server. After hydration, the root tracks the last heading to pass the reading line, accounting for CSS scroll padding and heading scroll margin. At the end of a scrollable viewport, the last mounted heading becomes current. Pointer activation scrolls in 200 ms and yields to manual input. Keyboard activation and reduced motion use an instant jump.

## API

| Part      | Behavior                                                                                                                                                                                                                     |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Root`    | Provides state. Takes `items`, optional `contentRoot` and `scrollRoot` elements, and optional `defaultActiveId` and `onActiveIdChange`. A controlled `activeId` supplies the current section and disables built-in tracking. |
| `Nav`     | Renders a navigation landmark. Supports explicit `aria-label` or `aria-labelledby`.                                                                                                                                          |
| `Title`   | Renders an `h2` and labels its enclosing navigation landmark. Use `render` to change the heading level.                                                                                                                      |
| `List`    | Renders an ordered list. Nest a list inside an item for a semantic hierarchy.                                                                                                                                                |
| `Item`    | Renders a list item. Optional `depth` is exposed as `data-depth`.                                                                                                                                                            |
| `Link`    | Renders a fragment anchor from `targetId`. Current links expose `data-active` and `aria-current="location"`.                                                                                                                 |
| `Trigger` | Renders a button that reports `targetId` to `Root.onNavigate`. Use it for app-managed destinations such as unmounted chat turns.                                                                                             |

`useTableOfContents()` returns `{ activeId, items }` from the nearest root. The entries keep their document order, and sibling views read the same entries and active section as the root updates.

`onNavigate(id, details)` runs for ordinary link activation and for triggers. Use `details.cancel()` to take over link navigation. A link’s `deferNavigation` callback can schedule its normal navigation after an enclosing overlay closes.

## Custom links

Use the Base UI `render` prop to supply your app’s anchor or router link. Pass the provided props to the rendered anchor, including its ref, click handler, and accessibility attributes. A renderer that requires a route prop can map the generated fragment to that prop.

```tsx
<Toc.Link
  targetId="installation"
  render={({ href, ...anchorProps }) => <AppLink {...anchorProps} to={href ?? "#installation"} />}
>
  Installation
</Toc.Link>
```

The default `href` is the encoded fragment for `targetId`. You can supply an explicit `href` when your app needs a full URL. The actual link must point to the current document and matching heading for the TOC to animate the jump. Other destinations and modified clicks follow the link component’s normal behavior.

## Streamed Markdown

Use `useTableOfContentsHeadings(contentRoot, idPrefix)` with a callback ref on the element that contains one rendered response. Pass the resulting entries to `Root`. The hook reads committed heading markup as it changes, preserves existing IDs, and assigns missing IDs using the response prefix and heading position. Supply a unique prefix per append-only response. For content that reorders or inserts headings above existing ones, provide stable IDs in the renderer. In virtualized chat, keep the outline entries in the transcript model and delegate navigation through `Trigger`.
