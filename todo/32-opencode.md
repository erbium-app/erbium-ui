# 32 — OpenCode contracts

Work to move the chat and agent components from TanStack AI's vocabulary to OpenCode v2's. This file records what OpenCode provides, what each component takes today, what it will take, and the order of work. Keep it current.

## Sources read

- OpenCode (`/Volumes/AlirezaDev/Codes/Chat/opencode`), v2 packages:
  - `packages/schema/src/session-message.ts` — `SessionMessage.Info`: `user`, `assistant` (`content`: `text` | `reasoning` | `tool`, `time`, `retry`, `error`, `cost`, `tokens`), `compaction`, `idle`, `system`, `synthetic`, `skill`, `shell`, `agent-switched`, `model-switched`, `location-switched`. Tool state is one entry: `streaming` (partial string `input`), `running` (parsed `input`, `metadata` progress, optional durable `data`), `completed` (`input`, `content`, `metadata`), `error` (`input`, `error`, `content`).
  - `packages/schema/src/session-event.ts` — durable and ephemeral events: `session.step.*`, `session.text.*` (started/delta/ended), `session.reasoning.*`, `session.tool.*` (input.started/delta/ended, called, durable, progress, success, failed), `session.retry.scheduled`, `session.compaction.*`, `session.execution.*`, `session.inbox.*` (enqueued/delivered/cancelled/delivery.changed), `session.revert.*`, `session.agent.selected`, `session.model.selected`.
  - `packages/schema/src/session-status-event.ts` — `SessionStatusEvent.Info`: `{ type: "idle" } | { type: "busy" } | { type: "retry"; attempt; message; next; action? }`.
  - `packages/client/src/solid/connection.ts` — connection is `connected | connecting | reconnecting`.
  - `packages/schema/src/session-inbox.ts` — inbox item with `delivery: "steer" | "queue"`.
  - `packages/schema/src/permission.ts` — `Permission.Request` (`action`, `resources`, `save`, `message`, `metadata`, `source`) and `Permission.Reply` = `once | always | reject`; events `permission.asked` / `permission.replied`.
  - `packages/schema/src/form.ts` (and `question.ts`) — forms replace interactive questions: `Form.Info` has fields (`string`, `number`, `integer`, `boolean`, `multiselect`, `external`) with `required`, `when`, `options`, `default`; `Form.Answer` is a record; events `form.created` / `form.replied` / `form.cancelled`.
  - `packages/schema/src/file-diff.ts` — `FileDiff.Info` (`file`, `patch`, additions, deletions, status); `session-revert.ts` — staged/cleared/committed.
  - `packages/schema/src/token-usage.ts`, `session-context-usage.ts`, `session-error.ts`.
  - `packages/core/src/session/message-updater.ts` and `packages/client/src/solid/data.ts` — the authoritative event-to-message fold, mirrored (not copied) by our display reducer.
- Erbium app commit `5e8d0b9`:
  - `apps/api/src/opencode.ts` embeds `@opencode/sdk/workerd`, bridges permissions/questions, steering and pauses.
  - `modules/ai/src/chat/messages.ts`, `client.ts` keep TanStack's AG-UI shapes (`thinking`, `tool-call`/`tool-result`, `input-streaming`, `approval-requested`, `awaiting-input`) — the leftover this work removes.
  - `apps/web/src/components/chat/*` and `apps/web/src/chat/*` show real screens and glue.
- Erbium UI current contracts:
  - `@erbium/core/streaming-response` — `ResponseStatus` = TanStack `ready | submitted | streaming | error`.
  - `blocks/streaming-response.tsx` — `text`, `status`, `error`.
  - `blocks/trace.tsx` — `TraceStatus` = TanStack tool part states (`awaiting-input`, `input-streaming`, `input-complete`, `approval-requested`, `approval-responded`, `streaming`, `complete`, `error`).
  - `react/composer` — `ComposerChat` is `{ status, isLoading, isHydrating, interrupts, stop }`; `composerPhase` = `loading | ready | submitted | streaming | asking | error`; `composerContentParts`/`fileContentSource` emit TanStack content parts/sources.
  - `ui-native/message.tsx`, `streaming-response.tsx` — same TanStack `ResponseStatus`.
  - `showcase/src/streaming.ts`, `simulated-chat.ts` — scripted TanStack `useChat` runs.

## Contract decisions

- **Types come from `@opencode/schema` (type-only), pinned to the catalog version (2.6.7), and are re-exported from `@erbium/core/opencode`.** They are erased at runtime, so no server or schema runtime is pulled into a UI bundle. Pinning keeps names and shapes in step with the source of truth instead of maintaining a parallel copy; registry items that expose these types list the package. `@erbium/core/opencode` is the one place that knows OpenCode.
- **Response status is OpenCode's `SessionStatus`** (`idle | busy | retry`) plus an explicit `ConnectionStatus` (`connected | connecting | reconnecting`) for reconnecting. Error is no longer a status: pass the assistant's `SessionError.Error` (or React node) as `error`.
- **Trace status is OpenCode's tool state status** (`streaming | running | completed | error`).
- **Composer chat is OpenCode state**: `status: SessionStatus`, `permissions: Permission.Request[]`, `forms: Form.Info[]`, `connection?`, `isHydrating?`, `stop?`. Composer phase is `loading | idle | busy | asking`. Questions/permissions are answered by their own blocks (`Approval`, `Questionnaire`), not by turning the draft into an answer.
- **Composer prompt output is OpenCode `PromptInput`**: `composerPrompt(message)` returns `{ text, files? }` where each upload becomes `{ uri, name?, source? }`, and `fileDataUri` produces a `data:` URI. `ComposerContentPart`/`ComposerContentSource` go away.
- **One pure reducer** (`applySessionEvent`, `reduceSessionEvents`) folds OpenCode events into `{ messages, permissions, forms, inbox, status, connection, usage, context, revert, agent, model }`. Live and replay use the same function.
- **View mapping**: `SessionMessage.Info` renders through `Message`, `StreamingResponse` (assistant text + error), `Trace` (reasoning and tool entries with their OpenCode state), `Approval` (permission request with once/always/reject), `Questionnaire`/field controls (form), `DiffView` (`FileDiff.Info.patch`), `Marker` (compactions, idle, system, agent/model switches), `ContextMeter` (usage window/cost).

## Order of work

1. Core: `@opencode/schema` dependency, `packages/core/src/opencode` types, status helpers, reducer, tests; update `streaming-response` re-exports.
2. Headless React/RN: streaming-response exports; composer session/action/core types and `composerPrompt`/`fileDataUri`; tests and docs.
3. Styled web: `StreamingResponse`, `Trace`, `Message`, `Composer` blocks, showcase scripted OpenCode events/reducer and all examples; tests.
4. Native: `streaming-response`, `message`, native showcase example; tests.
5. Docs: update affected pages, React/Native docs, READMEs, changelog upgrade notes, version bumps; regenerate registry (`vp run registry`, `vp run native:registry`).
6. Website: replace TanStack AI server/client with an OpenCode-shaped scripted runtime, reducer client, updated components/tests; remove dependencies.
7. Registry build + update the Erbium app via `erbium update --registry`, replace leftover TanStack vocabulary in chat files, delete glue, pass chat tests and web/api/ai type checks.
8. Full checks, release check, local commits in both repositories.
