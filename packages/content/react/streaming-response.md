---
title: "Streaming Response"
description: "The status of a streamed reply and the checks a view renders it with."
---

The lifecycle of a reply that streams in, and the checks [styled Streaming Response](/docs/blocks/streaming-response) renders with. Reading the stream is your AI client's job: `ResponseStatus` is TanStack AI's chat status, so `useChat`'s `status` passes straight through. Nothing here imports React, so servers can use it.

**Import:** `@erbium-ui/react/streaming-response`, or `@erbium-ui/react/streaming-response/core`. Both export the same functions.

## Anatomy

```tsx
import { isResponseBusy } from "@erbium-ui/react/streaming-response";

const { status } = useChat({ connection, threadId });

isResponseBusy(status); // true while text can still arrive
```

## API

| Export | Description |
| --- | --- |
| `ResponseStatus` | `"ready"`, `"submitted"`, `"streaming"` or `"error"`: TanStack AI's `ChatClientState`. |
| `isResponseBusy(status)` | Whether more text can arrive. |
| `isResponseSettled(status)` | Whether the response finished, successfully or not. |
| `isResponsePending(status, text)` | Whether to show a waiting state. |
| `isRemoteUrl(url)` | Whether a URL leaves the page's origin over the web, such as an image to block. |
