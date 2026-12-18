---
title: "Message Scroller"
description: "Keeps conversations in view as messages arrive."
---

## Usage

A chat transcript that follows streamed replies while the reader is at the end, starts each new turn near the top, and never moves the reader against their intent.

**Import:** `@erbium/ui/components/message-scroller`

```tsx
<MessageScroller autoScroll defaultScrollPosition="last-anchor">
  <MessageScrollerViewport>
    <MessageScrollerContent aria-busy={isResponseBusy(status) || undefined}>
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

`MessageScroller` fills its parent, so give the parent a height. Wrap every row in `MessageScrollerItem` with a stable `messageId`.

## Behavior

- **Following.** With `autoScroll`, the view keeps to the end as a reply streams. Scrolling up stops following, and scrolling back within `scrollEndThreshold` (80px) of the end, or pressing `MessageScrollerButton`, follows again.
- **Turns.** A new row marked `scrollAnchor` starts near the top, with `scrollPreviousItemPeek` (64px) of the previous turn above it. The reply grows below it, and the view follows once the reply fills it.
- **Holding the place.** Selecting text, opening a disclosure, loading earlier messages, and content changing above the view leave what the reader sees where it is.
- **Opening.** `defaultScrollPosition` is `"last-anchor"` (the last turn from its start), `"end"` or `"start"`. The viewport stays hidden until it is placed. Replacing every row, as switching conversations does, opens the new one the same way.

The root and viewport carry `data-following`, `data-anchored` and `data-autoscrolling` for styling.

## Scroll restoration

Under TanStack Router with `scrollRestoration`, pass `scrollRestorationId` so the reader returns to their place after navigating back or reloading. Give each conversation its own id:

```tsx
<MessageScroller autoScroll scrollRestorationId={`transcript-${threadId}`}>
  {/* transcript */}
</MessageScroller>
```

The place is held while the messages render, until the reader scrolls. A place at the end follows the reply from there.

## Hooks

Use them in any component inside `MessageScroller`.

| Hook | Returns |
| --- | --- |
| `useMessageScroller()` | `scrollToMessage(id, options)`, `scrollToEnd(options)`, `scrollToStart(options)` and `keep(element)`. |
| `useMessageScrollerState()` | `{ start, end, following, anchored }`. |
| `useMessageScrollerVisibility()` | `{ currentAnchorId, visibleMessageIds }`, measured only while read. |

## Accessibility

The viewport is a focusable region named "Messages", and the content is a `role="log"` that announces new rows. Set `aria-busy` on the content while a reply streams, so the finished reply is announced once. The button is inert while there is nothing to scroll to.

## Unstyled

The behavior comes from `@erbium-ui/react/message-scroller`. To use it with your own markup, or with another router, see the headless [Message Scroller](/docs/react/message-scroller).
