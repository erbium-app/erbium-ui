---
title: "Streaming Response"
description: "OpenCode session contracts and the checks a reply view renders with."
---

Plain functions and OpenCode types for a view of a model's reply. They work on a server too.

Use the styled [Streaming Response](/docs/native/components/streaming-response) for Erbium’s design.

```tsx
import {
  isRemoteUrl,
  isResponseBusy,
  isResponsePending,
  reduceSessionEvents,
} from "@erbium-ui/react-native/streaming-response";
```

- `SessionStatus` and `ConnectionStatus`: OpenCode's session and connection statuses.
- `isResponseBusy(status)`: more text can still arrive (`busy` or `retry`).
- `isResponsePending(status, text)`: a turn is in flight and there is nothing to read yet.
- `isResponseReconnecting(connection)`: the event stream is reconnecting.
- `isRemoteUrl(url)`: the URL leaves the app over the web. Check it before drawing an image from a model.
- `applySessionEvent`, `reduceSessionEvents`: fold OpenCode events into a session view.
