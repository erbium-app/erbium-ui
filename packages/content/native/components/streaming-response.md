---
title: "Streaming Response"
description: "A model's reply as it arrives: Markdown, a waiting state, waits and errors."
---

Pass a session item as `row` with its `view`. Before the first item, render `StreamingResponsePending` with the view alone. For saved Markdown, pass only `text`. The host owns replay, connection state and retries.

A working turn shows Working until text arrives. Person and child waits show Needs an answer and Waiting for children. A stopped or failed turn keeps its preview and marks unfinished rows Incomplete. If the outcome is uncertain, refresh history before sending again. A failed tool alone does not end a turn.

The Markdown is drawn with this library's components: tables, task lists, code blocks and callouts such as `> [!NOTE]`. While text arrives, syntax that is still open is closed, so `**bold` never shows its asterisks.

Pass parts to change one of them:

```tsx
<StreamingResponse row={row} view={view}>
  <StreamingResponsePending>Searching…</StreamingResponsePending>
  <StreamingResponseContent onCopyCode={copy} onLinkPress={open} />
  <StreamingResponseError />
</StreamingResponse>
```

A link opens in the browser unless you pass `onLinkPress`. Remote images are left out, since a model that was tricked could send data away in their URL. Allow the ones you trust with `urlTransform`.

Code is not highlighted, and there is no caret where text arrives.
