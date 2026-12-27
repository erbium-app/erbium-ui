---
title: "Message"
description: "A conversation message with supporting details."
---

## Usage

Add an optional avatar, header, footer, and alignment to a conversation message.

**Import:** `@erbium/ui/components/message`

## Usage

**Note:** `Message` owns the row layout—avatar, alignment, header, and footer.

Render the visible message surface inside it with

[`Bubble`](/docs/components/bubble). For the scroll container around a

conversation, use [`MessageScroller`](/docs/components/message-scroller).

```tsx
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@erbium/ui/components/avatar";
import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import {
  Message,
  MessageAvatar,
  MessageContent,
} from "@erbium/ui/components/message";
```

```tsx
<Message>
  <MessageAvatar>
    <Avatar>
      <AvatarImage
        src="https://images.pexels.com/photos/1681010/pexels-photo-1681010.jpeg?auto=compress&cs=tinysrgb&w=256&h=256&fit=crop"
        alt="John Doe"
      />
      <AvatarFallback>JD</AvatarFallback>
    </Avatar>
  </MessageAvatar>
  <MessageContent>
    <Bubble>
      <BubbleContent>How can I help you today?</BubbleContent>
    </Bubble>
  </MessageContent>
</Message>
```

## Composition

Use the following composition to build a message:

Use `MessageGroup` to stack consecutive messages from the same sender:

```text
Message
├── MessageAvatar
└── MessageContent
    ├── MessageHeader
    ├── Bubble
    ├── MessageFooter
    └── MessageActions
        └── MessageAction
```

```text
MessageGroup
├── Message
└── Message
```

## Features

- Start and end alignment for sender and receiver rows via the `align` prop

- Avatar slot that anchors to the bottom of the message and stays clear of the footer

- Header and footer slots for sender names, status, and message actions

- Footer follows the message side; actions stay aligned on `align="end"` rows

- Group wrapper for stacking consecutive messages from the same sender

- Customizable styling through the `className` prop on every part

## Accessibility

`Message` is a presentational layout wrapper. Accessibility comes from the content you place inside it.

`MessageActions` is a toolbar named "Message actions", and each `MessageAction` takes its `label` as its accessible name and tooltip. Pass `aria-label` to `MessageActions` when a page has several and they need to be told apart. Pass `view` and `row` to `MessageActions` to guard changes during live, waiting or uncertain delivery. Keep copy available for settled text. Without a view, the caller controls visibility.

```tsx
<MessageActions>
  <MessageAction label="Retry">
    <Icon name="refresh-ccw" />
  </MessageAction>
</MessageActions>
```

For in-progress messages, use a [`Marker`](/docs/components/marker) with `role="status"` so assistive tech announces the update as it appears.

```tsx
<MessageFooter>
  <Button variant="ghost" size="icon" aria-label="Copy">
    <CopyIcon />
  </Button>
</MessageFooter>
```

```tsx
<Message>
  <Marker role="status">
    <MarkerIcon>
      <Spinner />
    </MarkerIcon>
    <MarkerContent>Checking the logs...</MarkerContent>
  </Marker>
</Message>
```
