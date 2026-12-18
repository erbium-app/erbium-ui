---
title: "Message Scroller"
description: "Keeps conversations in view as messages arrive."
---

## Usage

A chat scroll container that follows streamed replies, anchors new turns, opens saved transcripts at the right place, keeps the reader's place as content changes, and jumps to any message.

**Import:** `@erbium/ui/components/message-scroller`

## What makes a good streaming chat

Streaming breaks the old chat model of a list that grows at the bottom. Replies arrive in chunks while the reader may be reading, selecting, or scrolling back. The scroller decides when to follow, when to hold, and when to leave the reader alone:

1. **Move only when the reader asked to.** Following the end is opt-in with `autoScroll`, and only while the reader is there.
2. **Release on the reader's own movement toward the start.** Scrolling up by wheel, touch, keys, or the scrollbar stops following. Scrolling down at the end, pressing End, or clicking does not.
3. **Follow again from near the end.** Scrolling back to within `scrollEndThreshold` of the end, or pressing the end button, follows again.
4. **Start a new turn near the top.** A new anchor row sits near the top, with part of the previous turn above it, and the reply grows into the room below.
5. **Hold what the reader is looking at.** Selecting text, opening a disclosure, loading earlier messages, and content that grows above the view all leave the reader's place where it is.
6. **Reopen where the reader left off.** A saved transcript opens at its last turn, and a router can hand back the exact place.

## Anatomy

`MessageScroller` fills its parent, so place it inside a height-constrained container.

```tsx
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
```

```tsx
<MessageScroller autoScroll defaultScrollPosition="last-anchor">
  <MessageScrollerViewport>
    <MessageScrollerContent>
      {messages.map((message) => (
        <MessageScrollerItem
          key={message.id}
          messageId={message.id}
          scrollAnchor={message.role === "user"}
        >
          <Message align={message.role === "user" ? "end" : "start"}>
            <MessageContent>{message.text}</MessageContent>
          </Message>
        </MessageScrollerItem>
      ))}
    </MessageScrollerContent>
  </MessageScrollerViewport>
  <MessageScrollerButton />
</MessageScroller>
```

- **`MessageScroller`**: the root. It owns the scroll behavior, takes the behavior props, and frames the viewport and anything placed over it. Controls that use the hooks go inside it.
- **`MessageScrollerViewport`**: the scrolling element.
- **`MessageScrollerContent`**: the transcript, a `role="log"` live region.
- **`MessageScrollerItem`**: one row. Wrap every direct child of the content in one, whether it is a message, a marker, a typing indicator, or a "load earlier" row.
- **`MessageScrollerButton`**: scrolls to the end, or to the start with `direction="start"`. It is inert while there is nothing to scroll to.

## Turns and anchors

A turn is the part of the conversation that starts a new exchange, usually the reader's prompt and the reply below it. Mark the row that starts a turn with `scrollAnchor`. When a new anchor row arrives at the end, the scroller holds it near the top while the reply grows below it, and keeps `scrollPreviousItemPeek` pixels of the previous turn visible above it. Room is reserved below a short reply so the turn can sit there.

Anchors are not tied to roles. A system marker such as "Marcus joined the chat" can start a turn just as well. Typing indicators and history controls should not.

```tsx
<MessageScrollerItem messageId="marcus-joined" scrollAnchor>
  <Marker variant="separator">
    <MarkerContent>Marcus joined the chat</MarkerContent>
  </Marker>
</MessageScrollerItem>
```

A row counts as new the first time its `messageId` appears. A row that remounts, such as after a retry or when a filter changes, does not anchor again. Give rows stable ids.

## Following

With `autoScroll`, the view keeps to the end as content grows, while the reader is there. It follows in the same frame as the growth, so streamed text never flickers below the fold.

- Scrolling toward the start stops following. A wheel over a nested scroller that can still scroll, such as a long code block, belongs to that scroller.
- Selecting text holds the view, and a selection made while following stops it.
- Opening or closing a disclosure (any `[aria-expanded]` trigger or `<summary>`) keeps its trigger in place and stops following, so the change shows below it.
- Typing in a field never counts as scrolling.
- Scrolling back within `scrollEndThreshold` (80px by default) of the end follows again, as does `MessageScrollerButton` or `scrollToEnd`.

`autoScroll` composes with anchoring. Once a new turn's reply fills the view, the scroller hands over from holding the turn to following the end.

The root and viewport carry `data-following` while the view follows, `data-anchored` while it holds a new turn, and `data-autoscrolling` during a smooth jump.

```tsx
<MessageScroller autoScroll onFollowingChange={setFollowing}>
  {/* streamed turns */}
</MessageScroller>
```

## Opening position

`defaultScrollPosition` sets where a transcript opens:

- `"last-anchor"` shows the last turn from its start, with part of the turn before it. When the last turn fits the view, it opens at the end.
- `"end"` opens at the latest message.
- `"start"` opens at the beginning.

The position applies once the first rows render. Until then, the root and viewport carry `data-pending-scroll`, and the styled viewport stays invisible, so a server-rendered transcript doesn't flash its first messages before it moves.

## Scroll restoration

Under TanStack Router with `scrollRestoration`, pass `scrollRestorationId` so a reader who comes back through history or a reload finds the conversation where they left it. Give each conversation its own id:

```tsx
<MessageScroller
  autoScroll
  defaultScrollPosition="last-anchor"
  scrollRestorationId={`transcript-${threadId}`}
>
  {/* transcript */}
</MessageScroller>
```

Router saves the viewport's place, and the scroller restores it:

- It holds the place while the messages render and grow, as Markdown formats, code highlights, and replies stream, until the reader scrolls.
- A place at the end follows the reply from there.
- The server can't know the place, so it applies after hydration. A first visit opens at `defaultScrollPosition`.

For another router, use the headless [Message Scroller](/docs/react/message-scroller) and pass the saved place as `restoreScrollTop`.

## Earlier messages and layout changes

When older rows are prepended, or content above the view grows as images load and code highlights, the row at the top of the view stays where it is. Browser scroll anchoring is off in the viewport, so it never fights the scroller.

Rows can animate their entrance with `transform` and `opacity`. Don't animate height, margin, or padding, which move the rows the scroller measures.

## Commands and state

Use the hooks in any component inside `MessageScroller`, such as an outline, search results, or a toolbar placed over the viewport.

```tsx
import {
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
} from "@erbium/ui/components/message-scroller";

const { scrollToMessage, scrollToEnd, scrollToStart, keep } =
  useMessageScroller();
const { start, end, following, anchored } = useMessageScrollerScrollable();
const { currentAnchorId, visibleMessageIds } = useMessageScrollerVisibility();
```

- `scrollToMessage(id, { align, behavior, scrollMargin })` targets an item's `messageId`. A row that isn't rendered yet is scrolled to once it is, which covers permalinks that resolve before the transcript mounts.
- `keep(element)` holds an element in place through the layout change that follows, for content that changes without a disclosure trigger.
- `useMessageScrollerScrollable` reports whether there is content toward each end, beyond `scrollEndThreshold` for the end.
- `useMessageScrollerVisibility` reports the turn the reader is in and the rows on screen, in document order. It only measures while something reads it.

## Performance

Scroll position, anchoring, and following are tracked outside React state and written to `data-*` attributes, so scrolling and streaming never rerender rows. Rows render in full for selection, copy, find in page, server rendering, and assistive technology.

The styled `MessageScrollerItem` doesn't use `content-visibility: auto`. A skipped row reports a placeholder size until the browser renders it, which would anchor a new turn in the wrong place for a frame.

## Virtualization

Most transcripts never need virtualization. For one that does, use `MessageScrollerViewport` as the scroll element and let the virtualizer own the rows.

```tsx
const viewportRef = React.useRef<HTMLDivElement>(null);

const virtualizer = useVirtualizer({
  count: messages.length,
  getScrollElement: () => viewportRef.current,
  estimateSize: () => 86,
  getItemKey: (index) => messages[index]?.id ?? index,
});

<MessageScroller>
  <MessageScrollerViewport ref={viewportRef}>
    <MessageScrollerContent
      className="relative block"
      style={{ height: virtualizer.getTotalSize() }}
    >
      {virtualizer.getVirtualItems().map((item) => (
        <div
          key={item.key}
          ref={virtualizer.measureElement}
          data-index={item.index}
          className="absolute inset-s-0 top-0 w-full"
          style={{ transform: `translateY(${item.start}px)` }}
        >
          <Message>{messages[item.index]?.content}</Message>
        </div>
      ))}
    </MessageScrollerContent>
  </MessageScrollerViewport>
</MessageScroller>;
```

## Accessibility

- `MessageScrollerViewport` is a focusable region named "Messages", so keyboard users can scroll the transcript. Pass `aria-label` to name it after the conversation.
- `MessageScrollerContent` is a `role="log"` live region that announces added rows. Pass `aria-busy` while a reply streams, so the finished row is announced once instead of token by token.
- `MessageScrollerButton` is inert and out of the focus order while there is nothing to scroll to.

```tsx
<MessageScrollerContent aria-busy={isResponseBusy(status) || undefined}>
  {/* messages */}
</MessageScrollerContent>
```

## Unstyled

The behavior comes from `@erbium-ui/react/message-scroller`. To use it with your own markup and styles, see the headless [Message Scroller](/docs/react/message-scroller).
