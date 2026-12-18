---
title: "Message Scroller"
description: "Headless chat transcript scrolling that follows replies, anchors turns and keeps the reader's place."
---

The scrolling behind a chat transcript. It follows a streamed reply while the reader is at the end, holds a new turn near the top while its reply grows, keeps the reader's place as content above changes or older messages load, and restores a saved position. It doesn't own messages, AI state, or routing: a router hands it the place to restore.

Use [styled Message Scroller](/docs/components/message-scroller) for Erbium's frame, end button, and TanStack Router scroll restoration.

**Import:** `@erbium-ui/react/message-scroller`

## Anatomy

```tsx
import { MessageScroller } from "@erbium-ui/react/message-scroller";

<MessageScroller.Root autoScroll defaultScrollPosition="last-anchor">
  <MessageScroller.Viewport>
    <MessageScroller.Content>
      {messages.map((message) => (
        <MessageScroller.Item
          key={message.id}
          messageId={message.id}
          scrollAnchor={message.role === "user"}
        >
          {message.text}
        </MessageScroller.Item>
      ))}
    </MessageScroller.Content>
  </MessageScroller.Viewport>
  <MessageScroller.Button>Latest</MessageScroller.Button>
</MessageScroller.Root>;
```

Give the viewport a height and `overflow-y: auto`. The root frames the viewport, so position the button against it.

## Modes

The scroller is in one of four modes, written to the root and viewport as attributes:

| Mode | Attribute | Behavior |
| --- | --- | --- |
| Following | `data-following` | Keeps to the end as content grows, in the same frame. Only with `autoScroll`. |
| Anchored | `data-anchored` | Holds a new anchor row near the top, reserving room below a short reply. Hands over to following once the reply fills the view. |
| Reading | none | Keeps the row at the top of the view in place as content changes above or below it. |
| Restoring | none | Holds `restoreScrollTop` while rows settle, until the reader scrolls. |

The reader's own movement toward the start (wheel, touch, scroll keys, or the scrollbar) leaves following and anchoring. Movement down at the end, End, and clicks don't. Scrolling down within `scrollEndThreshold` of the end follows again. When every row is replaced at once, as switching conversations does, the scroller opens the new transcript again. A selection made while following, and a click on a disclosure trigger (`[aria-expanded]` or `<summary>`), switch to reading with that element held in place.

## Router scroll restoration

Pass the saved position as `restoreScrollTop`. It may arrive after mount, such as after hydration, and applies unless the reader has already scrolled. A position at the end follows from there with `autoScroll`. Name the viewport the way your router saves elements, such as TanStack Router's `data-scroll-restoration-id`:

```tsx
const entry = useElementScrollRestoration({ id });
const restoreScrollTop = useHydrated() ? entry?.scrollY : undefined;

<MessageScroller.Root autoScroll restoreScrollTop={restoreScrollTop}>
  <MessageScroller.Viewport data-scroll-restoration-id={id}>
    {/* transcript */}
  </MessageScroller.Viewport>
</MessageScroller.Root>;
```

## API reference

### Root

Owns the scroller and provides it to the parts and hooks. Renders a `<div>`.

| Prop                     | Type                                | Default |
| ------------------------ | ----------------------------------- | ------- |
| `autoScroll`             | `boolean`                           | `false` |
| `defaultScrollPosition`  | `"start" \| "end" \| "last-anchor"` | `"end"` |
| `restoreScrollTop`       | `number`                            | —       |
| `scrollEndThreshold`     | `number`, in pixels                 | `80`    |
| `scrollPreviousItemPeek` | `number`, in pixels                 | `64`    |
| `onFollowingChange`      | `(following: boolean) => void`      | —       |

`data-pending-scroll` marks the root and viewport until the opening position applies, so styles can hide the transcript until then. A transcript that opens at the start, with nothing to restore, renders placed.

### Parts

| Part | Element | Notes |
| --- | --- | --- |
| `Viewport` | `<div>` | `role="region"`, named "Messages", focusable. Turns off `overflow-anchor`. Holds a spacer after its children for the room reserved below an anchored turn. |
| `Content` | `<div>` | `role="log"` with `aria-relevant="additions"`. Set `aria-busy` while a reply streams. |
| `Item` | `<div>` | `messageId` (stable, defaults to its own id) and `scrollAnchor`. Carries `data-message-id` and `data-scroll-anchor`. |
| `Button` | `<button>` | `direction`: `"end"` (default) or `"start"`. Scrolls smoothly unless reduced motion is preferred. `data-active`, and `inert` while there is nothing to scroll to. |

### Hooks

| Hook | Returns |
| --- | --- |
| `useMessageScroller()` | `scrollToEnd(options)`, `scrollToStart(options)`, `scrollToMessage(id, { align, behavior, scrollMargin })` and `keep(element)`. |
| `useMessageScrollerState()` | `{ start, end, following, anchored }`. `end` is true beyond `scrollEndThreshold` of the end while not following. |
| `useMessageScrollerVisibility()` | `{ currentAnchorId, visibleMessageIds }`, measured only while subscribed. |

`scrollToMessage` returns `false` when the row isn't rendered yet, and scrolls to it once it is, unless the reader scrolls first. `keep(element)` holds an element in place through the next layout change and stops following.
