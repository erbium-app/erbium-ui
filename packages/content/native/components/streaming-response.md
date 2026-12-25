---
title: "Streaming Response"
description: "A model's reply as it arrives: Markdown, a waiting state and errors."
---

Pass all of the text received so far as `text`, with a `status`. The statuses are TanStack AI's, so `useChat`'s `status` passes straight through. `ready` is the default, so a saved message needs only `text`.

The Markdown is drawn with this library's components: tables, task lists, code blocks and callouts such as `> [!NOTE]`. While text arrives, syntax that is still open is closed, so `**bold` never shows its asterisks.

Pass parts to change one of them:

```tsx
<StreamingResponse error={error?.message} status={status} text={text}>
  <StreamingResponsePending>Searching…</StreamingResponsePending>
  <StreamingResponseContent onCopyCode={copy} onLinkPress={open} />
  <StreamingResponseError />
</StreamingResponse>
```

A link opens in the browser unless you pass `onLinkPress`. Remote images are left out, since a model that was tricked could send data away in their URL. Allow the ones you trust with `urlTransform`.

Code is not highlighted, and there is no caret where text arrives.
