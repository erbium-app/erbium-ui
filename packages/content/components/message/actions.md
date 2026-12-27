---
title: "Actions"
story: Actions
---

Put actions on a message in `MessageActions`, one `MessageAction` each, such as copy, retry, edit, fork or feedback. The row is a toolbar: it takes one Tab stop and the arrow keys move between actions, so a long transcript doesn't add a stop per button. `label` names the action for assistive technology and is its tooltip. With a [`TooltipProvider`](/docs/components/tooltip#setup) at the app root, the first tooltip waits and the ones after it open at once.

A disabled action, one that doesn't apply to this message, stays in the row and stays focusable, so the row keeps its size and the tooltip can still say what the action is.

## While a reply streams

Pass `view` and `row` to `MessageActions` to guard changes during live, waiting or uncertain delivery. Keep copy available for settled text. Without a view, the caller controls visibility.

```tsx
<MessageActions view={view} row={row}>
  <MessageAction label="Retry" onClick={retry}>
    <Icon name="refresh-ccw" />
  </MessageAction>
</MessageActions>
```

For a copy action, render a [`CopyButton`](/docs/blocks/copy-button) with `render`.

The row is as tall as a one-line `MessageFooter`, so one can stand in for the other, or appear when a reply finishes, without moving the transcript, and an avatar beside the message stays level with the bubble at any density. It lines up with the text above it: inset by the bubble's padding, or with its first icon flush with the text where there is no bubble or a ghost one. None of this takes a class from the app.
