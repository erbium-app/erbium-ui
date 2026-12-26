---
title: "Streaming Response"
description: "OpenCode's session status, events and checks a view renders with."
---

The contracts Erbium's chat and agent components use: OpenCode v2's session status, connection status and message types, the status checks a view renders with, and one pure reducer that folds ordered OpenCode events into a session view. Live streams and replayed logs pass through the same reducer, so the same events in the same order always give the same view. Nothing here imports React, so servers can use it too. The types come from `@opencode/client`'s wire shapes and are erased at build time; no OpenCode runtime is bundled.

**Import:** `@erbium-ui/react/streaming-response`

## Anatomy

```tsx
import {
  isResponseBusy,
  reduceSessionEvents,
} from "@erbium-ui/react/streaming-response";
import type {
  OpenCodeEvent,
  SessionStatus,
} from "@erbium-ui/react/streaming-response";

const status: SessionStatus = { type: "busy" };

isResponseBusy(status); // true while text can still arrive

const session = reduceSessionEvents(events); // messages, permissions, forms, inbox, status…
```

## Status

`SessionStatus` is OpenCode's `session.status`: `{ type: "idle" }`, `{ type: "busy" }` or `{ type: "retry"; attempt; message; next; action? }`. `ConnectionStatus` is `"connected"`, `"connecting"` or `"reconnecting"`.

| Export | Description |
| --- | --- |
| `SessionStatus` | OpenCode's session status, passed straight from `session.status`. |
| `ConnectionStatus` | OpenCode's client connection status. |
| `SessionStructuredError` | OpenCode's `SessionError.Error`: `type`, `message`, optional `status`, `response` and `retryAfterMs`. |
| `isResponseBusy(status)` | Whether more text can arrive: `busy` or `retry`. |
| `isResponseSettled(status)` | Whether the session has stopped. |
| `isResponsePending(status, text)` | Whether to show a waiting state: the session is busy and there is no text yet. |
| `isResponseReconnecting(connection)` | Whether the event stream is reconnecting. |
| `isRetryStatus(status)` | Narrows a status to its `retry` variant. |
| `sessionErrorText(error)` | A structured error as one readable sentence. |
| `isSessionError(value)` | Whether a value is a structured error rather than a node. |
| `isRemoteUrl(url)` | Whether a URL leaves the page's origin over the web, such as an image to block. |

## Messages and views

Types are re-exported from `@opencode/client` so components can take OpenCode values directly: `SessionMessageInfo` and its variants (`SessionMessageAssistant`, `SessionMessageAssistantText`, `SessionMessageAssistantReasoning`, `SessionMessageAssistantTool`, `SessionMessageCompaction`, `SessionMessageIdle`), tool states (`SessionMessageToolStateStreaming`, `SessionMessageToolStateRunning`, `SessionMessageToolStateCompleted`, `SessionMessageToolStateError`), `SessionMessageToolStateStatus`, `PermissionRequest`, `PermissionReply`, `FormInfo`, `FormField`, `FormAnswer`, `FormValue`, `SessionInboxInfo`, `SessionInboxDelivery`, `SessionContextUsageInfo`, `SessionContextUsageWindow`, `TokenUsageInfo`, `FileDiffInfo`, `SessionRevert`, `SessionPromptInput`, `PromptFileAttachment`, `OpenCodeEvent`.

| Export | Description |
| --- | --- |
| `assistantText(message)` | The assistant message's text parts, joined. |
| `sessionMessageText(message)` | Any message's readable text, for a title or copy action. |
| `toolContentText(content)` | Tool output content as plain text, one item per line. |
| `initialSessionState` | An empty session: no messages, permissions or forms, `idle` and `connected`. |
| `applySessionEvent(state, event)` | Folds one OpenCode event into a session view. |
| `reduceSessionEvents(events, initial?)` | Folds ordered events, live or replayed, into a session view. |

`OpenCodeSessionState` holds `messages`, `permissions`, `forms`, `inbox`, `status`, `connection`, and optional `usage`, `context`, `revert`, `agent` and `model`. `OpenCodeSessionEvent` is `OpenCodeEvent` plus the client connection event (`client.connection`) and the replay-only `session.message.content.updated` and `session.usage.recorded`.

```ts
const state = reduceSessionEvents(events);

state.messages; // SessionMessageInfo[]
state.status; // SessionStatus
state.permissions; // PermissionRequest[]
state.forms; // FormInfo[]
state.inbox; // SessionInboxInfo[] with steer or queue delivery
```
