---
title: "Streaming Response"
description: "The status of a streamed reply and the checks a view renders it with."
---

The lifecycle of a reply that streams in, and the checks [styled Streaming Response](/docs/blocks/streaming-response) renders with. Reading the stream is your AI client's job: TanStack AI's `useChat`, for example, gives each message's text, and its status maps onto `ResponseStatus`. Nothing here imports React, so servers can use it.

**Import:** `@erbium-ui/react/streaming-response`, or `@erbium-ui/react/streaming-response/core`. Both export the same functions.

## Anatomy

```tsx
import { isResponseBusy } from "@erbium-ui/react/streaming-response";
import type { ResponseStatus } from "@erbium-ui/react/streaming-response";

const status: ResponseStatus =
  chatStatus === "streaming" ? "streaming" : "complete";

isResponseBusy(status); // true while text can still arrive
```

## API

| Export | Description |
| --- | --- |
| `ResponseStatus` | `"idle"`, `"pending"`, `"streaming"`, `"complete"` or `"error"`. |
| `isResponseBusy(status)` | Whether more text can arrive. |
| `isResponseSettled(status)` | Whether the response finished, successfully or not. |
| `isResponsePending(status, text)` | Whether to show a waiting state. |
| `isRemoteUrl(url)` | Whether a URL leaves the page's origin over the web, such as an image to block. |
