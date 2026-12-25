---
title: "Streaming Response"
description: "The status of a reply that arrives as a stream."
---

Plain functions for a view of a model's reply. They work on a server too.

Use the styled [Streaming Response](/docs/native/components/streaming-response) for Erbium’s design.

```tsx
import {
  isRemoteUrl,
  isResponseBusy,
  isResponsePending,
} from "@erbium-ui/react-native/streaming-response";
```

- `isResponseBusy(status)`: more text can still arrive.
- `isResponsePending(status, text)`: a request is in flight and there is nothing to read yet.
- `isRemoteUrl(url)`: the URL leaves the app over the web. Check it before drawing an image from a model.
