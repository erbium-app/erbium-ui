---
title: "Streaming Response"
description: "Check session activity and remote URLs."
---

Import `SessionView` and `SessionItem` from `@erbium-ui/react-native/session`. The host supplies snapshots to the styled [Streaming Response](/docs/native/components/streaming-response).

## Anatomy

```tsx
import {
  isResponseBusy,
  isResponsePending,
  isRemoteUrl,
} from "@erbium-ui/react-native/streaming-response";

const busy = isResponseBusy(view);
const pending = isResponsePending(view, row);
```

## Status

- `isResponseBusy(view)` tests for `working`.
- `isResponsePending(view, row?)` requires a working turn and either no row or a running or streaming row from the current attempt with no text.
- `isRemoteUrl(url)` detects remote URLs before loading content.

## Messages and views

A working turn shows Working until text arrives. Person and child waits show Needs an answer and Waiting for children. A stopped or failed turn keeps its preview and marks unfinished rows Incomplete. If the outcome is uncertain, refresh history before sending again. A failed tool alone does not end a turn.
