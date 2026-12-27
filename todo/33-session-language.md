# 33 — Session language inventory

Reviewed 2026-12-27.

Inventory of every web, React Native, core, showcase, content, website, example, story and docs file that currently uses an OpenCode type or word, in preparation for moving the chat and agent components to our own session language. No component was changed.

Columns:

- **File** — source path.
- **Exported name** — public or default export at the path.
- **OpenCode surface** — each prop, callback, field or alias that carries an OpenCode type (or the OpenCode word when it is only a comment/prose reference).
- **Purpose** — what the file uses it for.
- **Tests** — covering tests, or `none` when there is no direct test.

## Core and shared contracts

| File | Exported name | OpenCode surface | Purpose | Tests |
| --- | --- | --- | --- | --- |
| `packages/core/src/opencode/index.ts` | All OpenCode re-exported types (`FileDiffInfo`, `FormAnswer`, `FormField`, `FormID`, `FormInfo`, `FormOption`, `FormValue`, `ModelRef`, `MoneyUSD`, `OpenCodeEvent`, `PermissionID`, `PermissionReply`, `PermissionRequest`, `PromptFileAttachment`, `SessionContextUsageInfo`, `SessionContextUsageWindow`, `SessionInboxDelivery`, `SessionInboxInfo`, `SessionMessageAssistant`, `SessionMessageAssistantReasoning`, `SessionMessageAssistantText`, `SessionMessageAssistantTool`, `SessionMessageCompaction`, `SessionMessageIdle`, `SessionMessageInfo`, `SessionMessageShell`, `SessionMessageToolStateCompleted`, `SessionMessageToolStateError`, `SessionMessageToolStateRunning`, `SessionMessageToolStateStreaming`, `SessionPromptInput`, `SessionRevert`, `SessionStatus`, `SessionStructuredError`, `TokenUsageInfo`, `ToolContent`); owned types `SessionMessageToolStateStatus`, `ConnectionStatus`, `OpenCodeConnectionEvent`, `OpenCodeReplayEvent`, `OpenCodeUsageEvent`, `OpenCodeSessionEvent`, `OpenCodeUsage`, `OpenCodeSessionState`; helpers `isResponseBusy`, `isResponseSettled`, `isResponsePending`, `isResponseReconnecting`, `isRetryStatus`, `sessionErrorText`, `isSessionError`, `assistantText`, `sessionMessageText`, `toolContentText`, `initialSessionState`, `applySessionEvent`, `reduceSessionEvents` | Re-exports `@opencode/client` types and defines event/usage/state aliases; helpers take `SessionStatus`, `ConnectionStatus`, `SessionMessageInfo`, `OpenCodeEvent`, `OpenCodeSessionState`, tool content and structured errors | Source of truth for session status, errors, tool states, prompt input and the event reducer used by web, native, showcase and website | `packages/core/src/opencode/index.test.ts` (status helpers, reducer live/replay parity, tool/text/reasoning/step/retry/permission/form/inbox/compaction/revert) |
| `packages/core/src/streaming-response/index.ts` | Re-exports `#opencode` helpers/types | `SessionStatus`, `ConnectionStatus`, `SessionStructuredError`, `SessionMessageInfo`, `OpenCodeEvent`, reducer and status helpers | Package entry for the shared streaming-response contracts | `packages/core/src/streaming-response/index.test.ts` (`isResponsePending`, `isRemoteUrl`) |
| `packages/react/src/streaming-response/index.ts` | Re-exports `#opencode`/`@erbium/core/streaming-response` | Same OpenCode types and helpers | Headless React entry for `@erbium-ui/react/streaming-response` | `packages/core/src/streaming-response/index.test.ts` |
| `packages/react-native/src/streaming-response/index.tsx` | Re-exports `@erbium/core/streaming-response` | Same OpenCode types and helpers | React Native entry for `@erbium-ui/react-native/streaming-response` | `packages/react-native/test/manifest.test.ts` (asserts OpenCode contract is type-only and `@opencode/client` is a dependency) |

## Headless React — Composer

| File | Exported name | OpenCode surface | Purpose | Tests |
| --- | --- | --- | --- | --- |
| `packages/react/src/composer/action.ts` | `composerPhase`, `decideComposerAction`, `isComposerPhaseBusy`; types `ComposerActionBlocker`, `ComposerActionName`, `ComposerAvailability`, `ComposerChat`, `ComposerDecision`, `ComposerPhase`, `ComposerSessionState`, `ComposerShortcutAction` | `ComposerChat.status: SessionStatus`; `ComposerChat.permissions?: readonly PermissionRequest[]`; `ComposerChat.forms?: readonly FormInfo[]`; `ComposerChat.connection?: ConnectionStatus` | Decides whether the composer sends, queues, stops or resumes from the OpenCode session state | `packages/react/src/composer/action.test.ts` |
| `packages/react/src/composer/use-session.ts` | `useComposerSession`; types `ComposerRootSession`, `ComposerSendDetails`, `ComposerSession`, `ComposerSessionOptions<Message>` | `ComposerSessionOptions.chat: ComposerChat`; `send(message, details)` where `details` includes `delivery: "queue" \| "steer"`; `steer?(message, { id }): Promise<boolean>`; returned `ComposerSession` feeds `Composer.Root` `session` | Exposes an OpenCode chat as the composer session (phase, availability, queue/steer, stop) | `packages/react/src/composer/session.test.tsx`, `packages/ui/test/composer-queue.test.tsx`, `packages/ui/test/composer-submit.test.tsx` |
| `packages/react/src/composer/core.ts` | `composerPrompt`, `fileDataUri`, `canSubmit`, `createComposerDelivery`, `acceptSubmission`, `createComposerDraft`, `readComposerDraft`, `COMPOSER_DRAFT_VERSION`; types `ComposerFileSource`, `ComposerPrompt`, `ComposerMessage`, `ComposerDraft`, `ComposerRequest`, `ComposerReceipt`, `ComposerSubmission` | `ComposerPrompt = Pick<SessionPromptInput, "agents" \| "files" \| "metadata" \| "skills" \| "text">`; `ComposerFile = NonNullable<SessionPromptInput["files"]>[number]`; `composerPrompt(message)` returns `ComposerPrompt` | Converts composer messages/drafts to OpenCode prompt input, including file data URIs | `packages/react/src/composer/core.test.ts` |
| `packages/react/src/composer/parts.tsx` | `Composer`, `ComposerIntent`, `ComposerRootProps` | `ComposerRootProps<Data, Intent, Result>.session?: ComposerSession<ComposerMessage<Data \| undefined, Result>>` | Root component that binds an OpenCode session (`phase`, `stop`) to the composer controls | `packages/react/src/composer/parts.test.tsx`, `packages/react/src/composer/composer-server.test.tsx` (no session) |
| `packages/react/src/composer/controls.ts` | `useComposerRootSession`, `useComposerAvailability`, `useComposerCanSubmit` (plus internal controls) | `useComposerRootSession(): ComposerRootSession \| null`; consumes `ComposerAvailability`; calls `session?.stop()`/`session?.resume()` via submit controls | Lets styled parts read the root OpenCode session phase and availability | `packages/react/src/composer/parts.test.tsx`, `packages/react/src/composer/queue.test.tsx`, `packages/ui/test/composer-submit.test.tsx` |
| `packages/react/src/composer/queue-actions.ts` | `useComposerQueueActions`, `ComposerQueueActionOptions`, `ComposerQueueShortcuts` | Reads `useComposerAvailability()` and root session queue state | Queue row actions (send now, edit, remove, retry/resume) follow composer availability | `packages/react/src/composer/queue.test.tsx` |
| `packages/react/src/composer/use-stash.ts` | `useComposerStash` | Reads `useComposerAvailability()` | Stash chip/actions follow composer availability | `packages/react/src/composer/stash.test.tsx` |
| `packages/react/src/composer/index.ts`, `client.ts`, `attachments.tsx` | Composer public exports | Re-export the above; `attachments.tsx` has no OpenCode types | Public entry and attachment controls; no direct OpenCode type in these files beyond re-exports | Existing composer tests (`parts`, `core`, `session`, `files`, `draft`, `queue`, `recall`, `references`) |
| `packages/react/src/composer/{action.core,session,parts,queue,files,draft,recall,refocus,references}.test.*` | Test files | Imports `ComposerChat`, `ComposerSessionOptions`, `ComposerMessage`, `PermissionRequest`, `FormInfo`, `SessionStatus`/fixtures | Cover action decisions, prompt conversion, root session, requests, queue, files, draft, recall, references and refocus | These tests are the coverage for the composer files above |

## Web components and blocks (`packages/ui`)

| File | Exported name | OpenCode surface | Purpose | Tests |
| --- | --- | --- | --- | --- |
| `packages/ui/src/blocks/streaming-response.tsx` | `StreamingResponse`, `StreamingResponseContent`, `StreamingResponsePending`, `StreamingResponseError`, `StreamingResponseActions`, `useStreamingResponse`, `preloadStreamingResponse`; types `StreamingResponseProps`, `StreamingResponseContentProps`, `StreamingResponseState` | `StreamingResponseProps.status?: SessionStatus`; `connection?: ConnectionStatus`; `error?: ReactNode \| SessionStructuredError`; re-exports `ConnectionStatus`, `SessionStatus`, `SessionStructuredError`; uses `isResponseBusy`, `isResponsePending`, `isResponseReconnecting`, `isSessionError`, `sessionErrorText` | Styled streaming reply surface that reflects OpenCode session status/connection/error and renders markdown | No direct web test under `packages/ui/test` (behavioral reducer/helpers covered by core tests; showcase variants exercise it) |
| `packages/ui/src/blocks/trace.tsx` | `Trace`, `TraceLine`, `TraceIcon`, `TraceTitle`, `TraceDescription`, `TraceCollapsible`, `TraceCollapsibleTrigger`, `TraceCollapsibleContent`; types `TraceCollapsibleProps`, `TraceStatus` | `TraceStatus = SessionMessageToolStateStatus`; `TraceLine.status?: TraceStatus` values `streaming \| running \| completed \| error` | Styled trace rows and tool-state indicators driven by OpenCode tool state status | No direct web test under `packages/ui/test` |
| `packages/ui/src/components/message.tsx` | `Message`, `MessageAction`, `MessageActions`, `MessageAvatar`, `MessageContent`, `MessageFooter`, `MessageGroup`, `MessageHeader` | `MessageActions.status?: SessionStatus` (default `{ type: "idle" }`, inert while `isResponseBusy`); re-exports/consumes `SessionStatus` | Keeps message actions available only when the reply is settled | `packages/ui/test/message.test.tsx` |
| `packages/ui/src/blocks/composer.tsx` | `Composer` compound object (`Root`, `Frame`, `Status`, `Input`, `Toolbar`, `DropOverlay`, `Queue`, `Requests`, `Stash`, `Submit`, `Stop`, …) | Root passes `session?: ComposerSession<...>` through `ComposerRootProps`; `Composer.Status` reads `useComposerRootSession()?.phase` | Styled composer wired to OpenCode session phase/availability | `packages/ui/test/composer-submit.test.tsx`, `composer-queue.test.tsx`, `composer-requests.test.tsx`, `composer-tools.test.tsx`, `composer-attachments.test.tsx` |
| `packages/ui/src/blocks/composer-queue.tsx` | `ComposerQueue`, `ComposerQueueProps`, `ComposerQueueShortcuts` | Consumes `ComposerQueue`/`ComposerMessage`/`useComposerQueueActions` (phase and availability) | Queue UI for prompts while a session is busy | `packages/ui/test/composer-queue.test.tsx` |
| `packages/ui/src/blocks/composer-requests.tsx` | `ComposerRequests`, `ComposerRequestsProps` | Consumes `PermissionRequest`, `FormInfo`, `FormAnswer`, `PermissionReply` through composer session `requests`/`respond` | Renders OpenCode permission and form requests in place of the prompt | `packages/ui/test/composer-requests.test.tsx` |
| `packages/ui/src/blocks/composer-submit.tsx` | `ComposerStop`, `ComposerSubmit` and types | Consumes `ComposerActionName`, `ComposerActionBlocker`, `ComposerDecision`, session phase (`session.stop`/`resume`) | One submit button for send/queue/stop/resume with tooltips/reasons | `packages/ui/test/composer-submit.test.tsx` |
| `packages/ui/src/blocks/composer-stash.tsx` | `ComposerStash`, `ComposerStashLabels`, `ComposerStashProps` | Uses `useComposerStash` availability (session-aware) | Stash chip and draft actions | `packages/react/src/composer/stash.test.tsx` (hook); no direct UI stash test |
| `packages/ui/src/blocks/composer-tools.tsx` | `ComposerTools` | Reads composer controls/availability (`ComposerAvailability`) | Toolbar tools menu gated by composer availability | `packages/ui/test/composer-tools.test.tsx` |

General no-OpenCode-use files in `packages/ui`: `packages/ui/src/blocks/reference-preview.tsx` (renders `StreamingResponse` with only `text`/children; no OpenCode props), `packages/ui/src/blocks/lightbox.tsx` (uses the lightbox/streaming markdown surface without OpenCode types), and all other `packages/ui/src/components`/`blocks` not listed above have **no change**.

## React Native UI (`packages/ui-native`)

| File | Exported name | OpenCode surface | Purpose | Tests |
| --- | --- | --- | --- | --- |
| `packages/ui-native/src/components/streaming-response.tsx` | `StreamingResponse`, `StreamingResponseContent`, `StreamingResponseError`, `StreamingResponsePending`, `useStreamingResponse`; types `StreamingResponseContentProps`, `StreamingResponseProps`, `StreamingResponseState` | `StreamingResponseProps.status?: SessionStatus`; `connection?: ConnectionStatus`; `error?: ReactNode \| SessionStructuredError`; re-exports `ConnectionStatus`, `SessionStatus`, `SessionStructuredError`; uses status/error helpers | Native styled streaming reply with OpenCode status, connection and error semantics | `packages/ui-native/src/components/streaming-response.test.tsx` (busy/pending, markdown callbacks, remote image/unsafe link) |
| `packages/ui-native/src/components/message.tsx` | `Message`, `MessageAction`, `MessageActions`, `MessageAvatar`, `MessageContent`, `MessageFooter`, `MessageGroup`, `MessageHeader` | `MessageActions.status?: SessionStatus`; re-exports `SessionStatus`; uses `isResponseBusy` | Native message actions follow reply status | `packages/ui-native/src/components/layout.test.tsx` (`Message` follows reply status, `MessageActions status`) |

Other `packages/ui-native` components (including `markdown.tsx`, which composes layout without OpenCode props) have **no change**.

## Showcase runtime and examples (`packages/showcase`)

| File | Exported name | OpenCode surface | Purpose | Tests |
| --- | --- | --- | --- | --- |
| `packages/showcase/src/opencode-script.ts` | `createScript`, `sessionID`, `textScript`, `toolScript`, `useScriptedSession`; types `ScriptStep`, `ScriptTool` | `ScriptStep.event: OpenCodeEvent`; uses `OpenCodeSessionState`, `applySessionEvent`, `reduceSessionEvents`, `initialSessionState` | Builds scripted OpenCode v2 events and plays them through the shared reducer | `packages/showcase/src/streaming.test.tsx`, `composer-session.test.tsx` |
| `packages/showcase/src/simulated-chat.ts` | `useSimulatedChat` | Uses/returns `ComposerChat`, `ComposerMessage`, `OpenCodeEvent`, reducer state; `chat satisfies ComposerChat` with `status`, `permissions`, `forms`, `connection`, `stop`; `send` with `{ delivery, id, signal }`; `steer` | Scripted chat session used by composer examples | `packages/showcase/src/composer-session.test.tsx`, `streaming.test.tsx` |
| `packages/showcase/src/streaming.ts` | `useSimulatedReply`; type `SimulatedReplyOptions` | Uses `OpenCodeSessionState`, reducer, `assistantText`; returns `status`, state, `text`, `reasoning`, `start`, `stop` | Scripted streaming reply state for streaming/trace examples | `packages/showcase/src/streaming.test.tsx` |
| `packages/showcase/src/composer/examples/requests.tsx` | `useExampleRequests`; type `ExampleRequest` | `PermissionRequest`, `FormInfo`, `FormAnswer`, `PermissionReply` | Demo permission/form responses for composer examples | `packages/showcase/src/composer-session.test.tsx` (overview approval flow) |
| `packages/showcase/src/composer/variants/agent.tsx` | `ComposerAgentExample` (default) | `useComposerSession` with `useSimulatedChat` (`ComposerChat`, `ComposerMessage`) | Composer agent picker example | `packages/showcase/src/composer-session.test.tsx` |
| `packages/showcase/src/composer/variants/follow-ups.tsx` | `ComposerFollowUpsExample` (default) | `useComposerSession` with `ComposerMessage`, queue, `steer` | Composer follow-up/queue/steer example | `packages/showcase/src/composer-session.test.tsx` |
| `packages/showcase/src/composer/variants/model.tsx` | `ComposerModelExample` (default) | `useComposerSession` with `useSimulatedChat` | Composer model picker example | `packages/showcase/src/composer-session.test.tsx` |
| `packages/showcase/src/composer/variants/overview.tsx` | `ComposerExample` (default) | `useComposerSession`, `ComposerMessage`, queue, `steer`, `useSimulatedChat` | Main composer overview (session, queue, requests) | `packages/showcase/src/composer-session.test.tsx` |
| `packages/showcase/src/composer/variants/session.tsx` | `ComposerSessionExample` (default) | `useComposerSession`, `ComposerMessage`, queue, `steer`, `useSimulatedChat` | Composer session/approval example | `packages/showcase/src/composer-session.test.tsx` |
| `packages/showcase/src/composer/variants/submit.tsx` | `ComposerSubmitExample` (default) | `ComposerChat`, `ComposerMessage`, `PermissionRequest`; `permission` fixture satisfies `PermissionRequest` | Composer submit states per session phase | `packages/showcase/src/composer-session.test.tsx` |
| `packages/showcase/src/streaming-response/variants/states.tsx` | `StreamingResponseStatesExample` (default) | Local fixtures typed `ConnectionStatus`, `SessionStatus`, `SessionStructuredError`; passes `status`/`connection`/`error` to `StreamingResponse` | Shows idle/busy/retry/reconnecting/error states | Showcase covers via `StreamingResponse` examples; no dedicated assertion in `streaming.test.tsx` |
| `packages/showcase/src/streaming-response/variants/actions.tsx` | `StreamingResponseActionsExample` (default) | `isResponseBusy(status)`, `useSimulatedReply` (`SessionStatus`), `StreamingResponse status={status}` | Actions appear when reply settles | No direct showcase test |
| `packages/showcase/src/streaming-response/variants/overview.tsx` | `StreamingResponseExample` (default) | `isResponseBusy(status)`, `useSimulatedReply`, `StreamingResponse status={status}` | Main streaming response demo | No direct showcase test |
| `packages/showcase/src/streaming-response/variants/custom-ui.tsx` | `StreamingResponseCustomUiExample` (default) | Uses `useSimulatedReply` (`SessionStatus`) and `StreamingResponse` pieces without typing props as OpenCode | Custom parts demo; indirect session status use | No direct showcase test |
| `packages/showcase/src/streaming-response/variants/markdown.tsx` | `StreamingResponseMarkdownExample` (default) | `StreamingResponse`/`StreamingResponseContent` only (`text`/markdown props) — no OpenCode type | Markdown rendering demo; included because it renders the component | No direct showcase test |
| `packages/showcase/src/streaming-response/catalog.tsx` | Catalog meta | References `StreamingResponse` component/props | Manifest/catalog for the streams page | Build/manifest checks |
| `packages/showcase/src/trace/variants/overview.tsx` | `TraceOverviewExample` (default) | `isResponseBusy`, `SessionMessageAssistant`, `SessionMessageAssistantTool`, `SessionMessageToolStateStatus`; `TraceLine status` | Maps OpenCode assistant/tool entries into trace rows | No direct showcase test |
| `packages/showcase/src/trace/variants/thinking.tsx` | `TraceThinkingExample` (default) | `isResponseBusy(status)`, `useSimulatedReply`; `TraceLine status={running ? "streaming" : "completed"}` | Reasoning trace demo | No direct showcase test |
| `packages/showcase/src/trace/variants/tool-calls.tsx` | `TraceToolCallsExample` (default) | `SessionMessageAssistantTool`, `SessionMessageToolStateStatus`; switches on `tool.state.status`; `isResponseBusy`; `TraceLine status` | OpenCode tool call states demo | No direct showcase test |
| `packages/showcase/src/trace/variants/status.tsx` | `TraceStatusExample` (default) | Uses `TraceLine status` string values (`completed`, `error`, `running`, `streaming`) typed by `TraceStatus` | Shows the four OpenCode-derived statuses | No direct showcase test |
| `packages/showcase/src/trace/variants/steps.tsx` | `TraceStepsExample` (default) | `TraceLine status="streaming"` | Trace steps demo using tool-state status | No direct showcase test |
| `packages/showcase/src/trace/variants/turn.tsx` | `TraceTurnExample` (default) | `TraceLine status="error"` | Trace turn demo | No direct showcase test |
| `packages/showcase/src/trace/variants/collapsible.tsx` | `TraceCollapsibleExample` (default) | `TraceLine status="error"` | Collapsible trace demo | No direct showcase test |
| `packages/showcase/src/trace/variants/description.tsx` | `TraceDescriptionExample` (default) | Only the word `useComposerSession` in example copy (no OpenCode type/prop) | Trace description text; incidental word only | No direct showcase test |
| `packages/showcase/src/message-scroller/variants/streaming-reply.tsx` | `MessageScrollerStreamingReplyExample` (default) | `isResponseBusy(status)`, `useSimulatedReply`, `StreamingResponse status` | Scrolling a streaming reply | No direct showcase test |
| `packages/showcase/src/table-of-contents/variants/streaming-chat.tsx` | `TableOfContentsStreamingChatExample` (default) | `isResponseBusy(status)`, `useSimulatedReply`, `StreamingResponse status` | Streaming chat TOC demo | No direct showcase test |
| `packages/showcase/src/editor-selection-popover/variants/ask.tsx` | `AskExample` (default) | `isResponseBusy(status)`, `useSimulatedReply` (`SessionStatus`) | Ask popover over a streaming reply | No direct showcase test |
| `packages/showcase/src/matrix/variants/trace.tsx` | `MatrixTraceExample` (default) | Imports `TraceStatus` (alias of `SessionMessageToolStateStatus`) and uses it for `result?: TraceStatus` | Matrix motion trace demo whose status type follows the trace status contract | No direct showcase test |

Incidental matches in `packages/showcase`: `form/examples/form-value.ts` (`FormValue` helper name only), `questionnaire/examples/*` and `questionnaire-animated.tsx` (`FormValue`-like local names only), `trace/run.ts` (`useScriptedRun` generic timed-step hook, no OpenCode type), and `dropzone/variants/composer.tsx`/`lightbox/variants/composer.tsx` (generic composer/lightbox examples with no OpenCode props). No change in these files.

## React Native app examples and Storybook

| File | Exported name | OpenCode surface | Purpose | Tests |
| --- | --- | --- | --- | --- |
| `apps/native/src/examples/streaming-response/basic.tsx` | `Basic` example (default) | `SessionStatus` state (`idle`/`busy`) passed to `StreamingResponse status` | Native streaming reply demo | No native example test |
| `apps/native/src/examples/streaming-response/states.tsx` | States example (default) | `StreamingResponse` `status`, `connection="reconnecting"`, `error` values (`SessionStatus`/`ConnectionStatus`/`SessionStructuredError`) | Native state gallery | No native example test |
| `apps/native/src/examples/streaming-response/markdown.tsx` | Markdown example (default) | `StreamingResponse` markdown props only (no OpenCode type) | Native markdown reply demo | No native example test |
| `apps/native/src/examples/message/conversation.tsx` | Conversation example (default) | `MessageActions` used without `status` (no OpenCode value) | Native message actions layout demo | No native example test |
| `apps/storybook/src/stories/{composer,trace,streaming-response,message,message-scroller,editor-selection-popover,table-of-contents,matrix}.stories.tsx` | Generated story wrappers | No direct OpenCode word/type; re-export showcase modules that live under the showcase rows above | Storybook adapters generated from showcase; no direct change needed beyond showcase migration | `packages/showcase` tests; generated-storyflow check |

## Website (`apps/website`)

| File | Exported name | OpenCode surface | Purpose | Tests |
| --- | --- | --- | --- | --- |
| `apps/website/src/chat/agent.server.ts` | `ScriptedPrompt`, `ScriptControl`, `drawImage`, `scriptedRun` | `ScriptedPrompt.delivery: SessionInboxDelivery`; `ScriptedPrompt.payload: AgentPrompt`; `scriptedRun(...): AsyncGenerator<OpenCodeEvent>`; uses `OpenCodeEvent`, `SessionInboxDelivery`, `SessionMessageToolStateCompleted` and OpenCode envelopes | Scripted server-side OpenCode session emitting v2 events (text, steps, tools, inbox, images) | `apps/website/src/chat/steering.test.ts`, `apps/website/src/components/chat-surface.test.tsx`, `transcript.test.tsx`, `composer.test.tsx` |
| `apps/website/src/chat/client.ts` | `useOpenCodeChat`; type `SendOptions` | Internal/response state `OpenCodeSessionState`; state/chunks typed `OpenCodeSessionEvent`; uses `applySessionEvent`, `initialSessionState`; returns `chat` with `connection`, `forms`, `isHydrating`, `permissions`, `status`, `stop` satisfying `ComposerChat` | Browser SSE reader that hydrates and follows an OpenCode run, reconnecting from last event id | `apps/website/src/components/chat-surface.test.tsx`, `composer.test.tsx`, `transcript.test.tsx` |
| `apps/website/src/chat/runs.server.ts` | `startRun`, `hydrateChat`, `followRun`, `cancelRun`, `steerRun` | Internal `StoredChat.state: OpenCodeSessionState`; `RunRecord.events: OpenCodeEvent[]`; `PromptFileAttachment`; uses `applySessionEvent`, `initialSessionState` | Server run log for scripted OpenCode turns, hydration and reader notification | `apps/website/src/chat/steering.test.ts` and component/chat tests via `scriptedAgent` |
| `apps/website/src/chat/schema.ts` | `Prompt`, `Chat`, `PromptFile`, `PromptInput`, `RunRequest`, `Steer`, `titleRunId`, `isTitleResult` | `PromptFile` mirrors OpenCode prompt input fields; comments call `PromptInput` "one OpenCode prompt" | HTTP schemas for prompts/files/runs/steering | `apps/website/src/chat/steering.test.ts` |
| `apps/website/src/chat/testing.ts` | `scriptedAgent` | Uses `initialSessionState`, `reduceSessionEvents`, `OpenCodeEvent`, `OpenCodeSessionState`; scripted event fixtures | In-memory fetch/chat double serving scripted OpenCode run endpoints | Used by `apps/website/src/components/composer.test.tsx`, `transcript.test.tsx`, `chat-surface.test.tsx`, `steering.test.ts` |
| `apps/website/src/chat/tools.ts` | `ReadFileInput`, `GenerateImageInput`, `GeneratedImage`, `AgentMessage`, `AgentPrompt` | `AgentMessage = SessionMessageInfo`; `AgentPrompt.files?: readonly PromptFileAttachment[]`; prompt metadata carries OpenCode inbox payload | Tool input/output schemas and agent message/prompt contracts | Used by website chat tests; no direct `tools.test.ts` |
| `apps/website/src/chat/steering.test.ts` | Test | Comment: request body mirrors OpenCode prompt fields; exercises `scriptedAgent`/steering | Verifies steering prompt/queue behavior | This test |
| `apps/website/src/chat/store.server.ts` | `listChats`, `findChat`, `createChat`, `touchChat`, `nameChat` | Comment only: "Transcripts live with their OpenCode runs" | In-memory chat list metadata; no OpenCode types | `apps/website/src/chat/titles.test.ts` and chat tests |
| `apps/website/src/http/api.ts` | `Api` endpoint group (website API) | Comment only: OpenCode prompt/events endpoints | Declares chat HTTP endpoints | Website tests via fetch double |
| `apps/website/src/http/website.ts` | Website API handlers (`websiteApi`) | Comments only: "Starts an OpenCode prompt", "Events are OpenCode v2 events" | Handlers for start/load/steer/follow requests | `apps/website/src/chat/steering.test.ts`, component chat tests |
| `apps/website/src/components/chat-surface.tsx` | `ChatSurface`, `ChatSurfaceProps`, `ChatLayout` (as used) | `useComposerSession`, `ComposerMessage`; `SessionStatus` (`shownStatus`, `idleStatus`); `chat` from `useOpenCodeChat` | Persisted chat page: load/hydrate/run/steer workspace chat, bind composer session to transcript | `apps/website/src/components/chat-surface.test.tsx` |
| `apps/website/src/components/transcript.tsx` | `GeneratedImage`, `sentDrafts`, `generatedImagesOf`, `imageReference`, `resolveImages`, `TranscriptTurns`, `Transcript` | Uses `SessionMessageAssistant`, `SessionMessageAssistantReasoning`, `SessionMessageAssistantTool`, `SessionMessageToolStateStatus`, `SessionStatus`, `PromptFileAttachment`, `isResponseBusy`, `sessionErrorText`; `Transcript`/`TranscriptTurns` props include `status: SessionStatus`; image/tool rendering reads OpenCode message content | Renders OpenCode transcript turns: reasoning, tool states, text, images, errors, pending state | `apps/website/src/components/transcript.test.tsx`, `chat-surface.test.tsx` |
| `apps/website/src/components/composer.tsx` | `promptScope`, `PromptMessage`, `toPrompt`, `steerPrompt`, `ComposerPanel`, `Composer` | `ComposerProps.session: ComposerSession<Snapshot>`; uses `composerPrompt`, `fileDataUri`, `ComposerSession`, `ComposerMessage` | Website chat composer wrapper converting messages to OpenCode prompt input and steering | `apps/website/src/components/composer.test.tsx`, `chat-surface.test.tsx` |
| `apps/website/src/components/chat-queue.ts` | `PromptQueue`, `queueOf` | `PromptQueue = ComposerQueue<ComposerMessage<unknown>>` | Typed queue alias for website prompts | `apps/website/src/components/composer.test.tsx`, `chat-surface.test.tsx` |
| `apps/website/src/components/chat-preview.tsx` | Preview components (chat preview) | Passes `status={{ type: "idle" }}` to `TranscriptTurns` (`SessionStatus`-shaped) | Landing/preview transcript; incidental OpenCode-shaped status literal | No direct test found |
| `apps/website/src/components/chat-surface.test.tsx` | Test | Uses `applySessionEvent`, `OpenCodeEvent`, `OpenCodeSessionState` | Covers hydration, live streaming, reconnect, composer session and transcript | This test |
| `apps/website/src/components/transcript.test.tsx` | Test | Uses `useComposerSession`, `ComposerMessage`, `SessionMessageInfo`, `SessionStatus` | Covers transcript rows, tool/reasoning content, pending status and images | This test |
| `apps/website/src/components/composer.test.tsx` | Test | Uses `useComposerSession`, `ComposerSessionOptions`, `ComposerMessage` | Covers website composer with OpenCode session/requests/queue/steering | This test |
| `apps/website/src/components/settings-members.tsx` | Settings component | False-positive match only: local `InviteFormValues` type includes the word `FormValue`; no OpenCode type | Member settings; no change | `apps/website/src/components/settings-members.test` (not present); covered by app build |

## Content, docs, changelog and README pages

| File | OpenCode surface | Purpose | Tests / checks |
| --- | --- | --- | --- |
| `packages/content/components/composer/index.md` | Prose/code samples: OpenCode session status, `useComposerSession`, `composerPrompt`, `ComposerChat`, permissions/forms, steering | Documents composer session contract, queue, requests, stash, submit states | Docs build/typecheck |
| `packages/content/components/composer/session.md` | Prose: OpenCode permission request and form | Story prose for composer session | Docs build |
| `packages/content/components/composer/submit.md` | Prose: "OpenCode session is doing" | Story prose for submit states | Docs build |
| `packages/content/components/streaming-response/index.md` | Prose/code: `isResponseBusy`, `status`, `connection`, `error`/`SessionStructuredError`, `applySessionEvent`, `opencode-script.ts` | Documents streaming response props and scripted OpenCode events | Docs build |
| `packages/content/components/streaming-response/actions.md` | Prose/status contract for `StreamingResponseActions` | Actions appear once reply settles | Docs build |
| `packages/content/components/message/index.md` | Prose `MessageActions status` contract and example status semantics | Documents message actions availability | Docs build |
| `packages/content/components/message/actions.md` | Prose/code `MessageActions status={status}` (reply status contract) | Documents message action toolbar | Docs build |
| `packages/content/components/message-scroller/index.md` | Code sample `isResponseBusy(status)` in `aria-busy` | Documents scrolling during streaming | Docs build |
| `packages/content/components/trace/index.md` | Prose/code: `TraceStatus`/`TraceLine status` as OpenCode tool state status; reasoning uses `streaming`/`completed`; example mapping | Documents trace status contract | Docs build |
| `packages/content/components/trace/status.md` | Prose: `TraceLine status` from OpenCode tool entry `state.status` | Trace status story | Docs build |
| `packages/content/components/trace/thinking.md` | Prose: OpenCode reasoning part `time.completed`, `StreamingResponse` status | Trace thinking story | Docs build |
| `packages/content/components/trace/tool-calls.md` | Prose: OpenCode tool entry `state.status` and metadata | Trace tool calls story | Docs build |
| `packages/content/components/trace/{collapsible,dialog,group,line,link}.md` | `TraceLine` demos without OpenCode words/types (only status prop usage) | Generic trace composition stories; no direct OpenCode prose | Docs build |
| `packages/content/native/components/streaming-response.md` | Prose/code: OpenCode session `status` (`idle`/`busy`/`retry`), `connection`, `error` | Native streaming response docs | Docs build |
| `packages/content/native/components/message.md` | Prose/code `MessageActions status` contract | Native message docs | Docs build |
| `packages/content/native/primitives/streaming-response.md` | Prose: `SessionStatus`, `ConnectionStatus`, `isResponseBusy`, reducer/OpenCode events | Native primitive docs | Docs build |
| `packages/content/react/streaming-response.md` | Prose/API: `SessionStatus`, `ConnectionStatus`, `OpenCodeEvent`, `SessionMessageInfo`, status helpers, reducer | Headless streaming response API reference | Docs build |
| `packages/content/react/composer.md` | Prose/API: `useComposerSession`, `ComposerChat`/`ComposerPrompt`, OpenCode session status/permissions/forms, `composerPrompt`, `fileDataUri` | Headless composer API reference and session rules | Docs build |
| `packages/content/changelog/0.19.0.md` | Changelog entries for OpenCode contracts (`SessionStatus`, `OpenCodeEvent`, composer session, native streaming response) | Release record | Docs build |
| `packages/content/changelog/native/0.3.0.md` | Native changelog entries for OpenCode streaming response/message status contracts | Release record | Docs build |
| `packages/content/changelog/0.2.0.md` | History note: old `ResponseStatus` values (`ready`/`submitted`/`streaming`/`error`) and `TraceStatus` tool call states + `streaming`; informational only | Historical release record; no change needed | Docs build |
| `packages/content/roadmap.md` | Prose mention of OpenCode in roadmap | Planning content | Docs build |
| `packages/react/README.md` | Table row for `@erbium-ui/react/streaming-response` (OpenCode session contracts); Composer section: OpenCode session status, permissions/forms, `useComposerSession`; streaming section: `SessionStatus`, `ConnectionStatus`, `SessionMessageInfo`, helpers, reducer | Package docs/README | Docs check/lint |
| `packages/react-native/README.md` | Table row: `streaming-response` "OpenCode session contracts, status checks and the event reducer." | Native package docs | Manifest/docs checks |
| `packages/content/components/reference-preview/index.md` | References `StreamingResponse` markdown rendering only, no OpenCode props/words | General reference preview docs; no change | Docs build |

Other content pages (general components, native primitives, blocks and stories without the rows above) have **no change**.

## Packaging and metadata references

| File | OpenCode surface | Purpose | Tests / checks |
| --- | --- | --- | --- |
| `package.json` (workspace catalog) | `@opencode/client` catalog version | Shared dependency catalog for core/react/react-native | Install/registry checks |
| `packages/core/package.json` | `@opencode/client` dependency and `#opencode` import alias | Core runtime/types for OpenCode contracts | `packages/core` tests, package checks |
| `packages/react/package.json` | `@opencode/client` dependency (for shared type/contract re-exports) | Headless package dependency | `packages/react` tests, manifest checks |
| `packages/react-native/package.json` | `@opencode/client` dependency; `./streaming-response` entry | Native package dependency and export entry | `packages/react-native/test/manifest.test.ts` |
| `packages/react-native/test/manifest.test.ts` | Asserts `@opencode/client` is type-only and records OpenCode contracts | Manifest alignment test | This test |

## Checks failing on `main` (at `c7d111262`)

### Docs tests — fixed

Command: `vp test run apps/docs`.

Before the fix, three tests in `apps/docs/native.test.ts` failed:

1. `native API tables > lists everything autocomplete exports` — expected the autocomplete API table to include every exported component, but the reader missed `AutocompleteClear` (aliased re-export `export { ComboboxClear as AutocompleteClear }`).
2. `native API tables > lists everything command exports` — expected `CommandCollection` and the other command exports, but the reader missed exports re-exported through a local alias.
3. `native pages > stepper shows only parts that exist` — the stepper anatomy has `Stepper.Root` and other namespaced parts, but the API namespace lookup returned an empty map because the namespace is re-exported via `export * from "./parts"` and has no local declaration in the entry.

Cause: `apps/docs/native-source.ts` only recorded `export { a } from "b"` re-exports; it did not record a local imported alias re-export (`import { a } from "b"; export { a as c }`) or follow a relative `export *` target. `apps/docs/native-api.ts`'s `partReader.namespace` only looked up local declarations and did not follow the imported module when the namespace had no local declaration.

Fix (small, confined to the docs source readers; no tests weakened or skipped):

- `apps/docs/native-source.ts`: when `export { local as exported }` has no `from` and the name is an imported alias not shadowed locally, map it in `module.imports`; added `readExportAll` to follow relative `export *` targets (`.tsx`/`.ts`), merge exported values/types into `module.exported`/`exportedTypes` and map `module.imports`.
- `apps/docs/native-api.ts`: `partReader.namespace` falls back to `follow(module, variable)` when there is no local declaration.

Verification: `vp test run apps/docs` passes (4 files, 150 tests), `vp check apps/docs/native-source.ts apps/docs/native-api.ts` passes, and `vp run docs:typecheck` passes.

### Workflow step "Verify shallow deploy checkout" — passes locally, no fix needed

The step in `.github/workflows/quality.yml` clones the working tree with `--depth 1 --no-tags`, asserts the clone is shallow, runs `sh packages/infra/scripts/prepare-history.sh`, then asserts it is no longer shallow and `HEAD` is unchanged.

I ran the exact step locally (temporary clone, macOS git 2.54.0) in four faithful setups: working-tree clone, nested directory clone, detached `pull_request` merge-ref simulation, and `sh`/`bash`/`dash` shells. All passed: the clone became unshallow and `HEAD` stayed equal to the commit. The only local setup that stayed shallow was cloning from an already-shallow outer clone (the fixture fetch inherits the outer shallow history); that is not the CI setup because the workflow's outer `actions/checkout` uses `fetch-depth: 0`. No workflow or script change was made.

### Release check — npm availability only

`vp run release:check` reports that the raised package versions are not on npm yet: `@erbium-ui/react 0.19.0`, `@erbium-ui/cli 0.4.2`, and `@erbium-ui/react-native 0.3.0`. This is the expected release state (the user must run `vp run release` before pushing); recorded, not changed.

## Final search check

Final search over `apps` and `packages` (excluding generated output, `bun.lock`, CSS, `todo` and `node_modules`) for `opencode` and every OpenCode type/helper/hook name listed in the headers was reconciled against the tables above:

- Every file in the search results is listed either in an inventory row or in the one-line no-change/incidental notes (`date-picker.tsx` `formValue`, `settings-members.tsx` `InviteFormValues`, showcase form/questionnaire `FormValue`-like names, `trace/run.ts`, generic `StreamingResponse`/`Composer` usages, generated Storybook wrappers, and old changelog text).
- No unlisted OpenCode-typed component, hook, example, story, docs page or website file remains.
