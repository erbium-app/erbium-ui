# 32 — OpenCode contracts

Work that moved the chat and agent components from the previous agent-AI vocabulary to OpenCode v2's. This file records what OpenCode provides, what each component took before, what it takes now, and the order of work. Keep it current.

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
  - `modules/ai/src/chat/messages.ts`, `client.ts` originally kept the previous protocol's message shapes (separate reasoning, call and result parts with its own streaming and approval states) — the leftover this work removed.
  - `apps/web/src/components/chat/*` and `apps/web/src/chat/*` show real screens and glue.
- Erbium UI contracts before this work (now replaced):
  - `@erbium/core/streaming-response` had the previous chat-status union and now exports OpenCode status, messages and the reducer.
  - `blocks/streaming-response.tsx`, `blocks/trace.tsx`, `react/composer` and the native message components took the previous status, tool states and composer session callbacks; they now take OpenCode values.
  - `showcase/src/streaming.ts`, `simulated-chat.ts` were scripted old-protocol runs; they now play OpenCode events and messages.

## Contract decisions

- **Types come from `@opencode/schema` (type-only), pinned to the catalog version (2.6.7), and are re-exported from `@erbium/core/opencode`.** They are erased at runtime, so no server or schema runtime is pulled into a UI bundle. Pinning keeps names and shapes in step with the source of truth instead of maintaining a parallel copy; registry items that expose these types list the package. `@erbium/core/opencode` is the one place that knows OpenCode.
- **Response status is OpenCode's `SessionStatus`** (`idle | busy | retry`) plus an explicit `ConnectionStatus` (`connected | connecting | reconnecting`) for reconnecting. Error is no longer a status: pass the assistant's `SessionError.Error` (or React node) as `error`.
- **Trace status is OpenCode's tool state status** (`streaming | running | completed | error`).
- **Composer chat is OpenCode state**: `status: SessionStatus`, `permissions: Permission.Request[]`, `forms: Form.Info[]`, `connection?`, `isHydrating?`, `stop?`. Composer phase is `loading | idle | busy | asking`. Questions/permissions are answered by their own blocks (`Approval`, `Questionnaire`), not by turning the draft into an answer.
- **Composer prompt output is OpenCode `PromptInput`**: `composerPrompt(message)` returns `{ text, files? }` where each upload becomes `{ uri, name?, source? }`, and `fileDataUri` produces a `data:` URI. `ComposerContentPart`/`ComposerContentSource` go away.
- **One pure reducer** (`applySessionEvent`, `reduceSessionEvents`) folds OpenCode events into `{ messages, permissions, forms, inbox, status, connection, usage, context, revert, agent, model }`. Live and replay use the same function.
- **View mapping**: `SessionMessage.Info` renders through `Message`, `StreamingResponse` (assistant text + error), `Trace` (reasoning and tool entries with their OpenCode state), `Approval` (permission request with once/always/reject), `Questionnaire`/field controls (form), `DiffView` (`FileDiff.Info.patch`), `Marker` (compactions, idle, system, agent/model switches), `ContextMeter` (usage window/cost).

## Order of work

1. Core: type-only types from `@opencode/client` (`@opencode/schema` was the survey source; the client wire shapes are the published contract), `packages/core/src/opencode` status helpers, reducer and tests; update `streaming-response` re-exports.
2. Headless React/RN: streaming-response exports; composer session/action/core types and `composerPrompt`/`fileDataUri`; tests and docs.
3. Styled web: `StreamingResponse`, `Trace`, `Message`, `Composer` blocks, showcase scripted OpenCode events/reducer and all examples; tests.
4. Native: `streaming-response`, `message`, native showcase example; tests.
5. Docs: update affected pages, React/Native docs, READMEs, changelog upgrade notes, version bumps; regenerate registry (`vp run registry`, `vp run native:registry`).
6. Website: replace the previous AI server/client with an OpenCode-shaped scripted runtime, reducer client, updated components/tests; remove dependencies.
7. Registry build + update the Erbium app via `erbium update --registry`, replace leftover TanStack vocabulary in chat files, delete glue, pass chat tests and web/api/ai type checks.
8. Full checks, release check, local commits in both repositories.

## Outcome

Done 2026-12-26. Core, React/RN headless, styled web/native, showcase, docs and website use OpenCode v2 contracts; the registry is regenerated and `@erbium-ui/react` 0.19.0, `@erbium-ui/react-native` 0.3.0 and `@erbium-ui/cli` 0.4.2 are raised with upgrade notes. The Erbium app was updated through the local registry build, its chat transcript/events use OpenCode message and event shapes, composer prompt helpers use `composerPrompt`/`fileDataUri`, and the app's chat tests and web/api/ai type checks pass. Owner steps: publish the three packages, then install the new versions in the app (its local package verification used a temporary local package build, not a committed path).
