---
title: "Streaming Response"
description: "A model's reply as it arrives: Markdown, a waiting state, retries and errors."
---

Pass all of the text received so far as `text`, with OpenCode's session `status` (`idle`, `busy` or `retry`), optional `connection` and `error`. `status` defaults to `{ type: "idle" }`, so a saved message needs only `text`. While the session is `busy` or `retry`, a pending marker shows `Thinking…`, `Retrying (attempt n)…` or `Reconnecting…`.

The Markdown is drawn with this library's components: tables, task lists, code blocks and callouts such as `> [!NOTE]`. While text arrives, syntax that is still open is closed, so `**bold` never shows its asterisks.

Pass parts to change one of them:

```tsx
<StreamingResponse error={reply.error} status={status} text={text}>
  <StreamingResponsePending>Searching…</StreamingResponsePending>
  <StreamingResponseContent onCopyCode={copy} onLinkPress={open} />
  <StreamingResponseError />
</StreamingResponse>
```

A link opens in the browser unless you pass `onLinkPress`. Remote images are left out, since a model that was tricked could send data away in their URL. Allow the ones you trust with `urlTransform`.

Code is not highlighted, and there is no caret where text arrives.
