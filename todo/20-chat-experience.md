# 20 — Chat experience: scrolling and rendering

Reviewed 2026-11-27; Elavie and the website chat added 2026-12-03. The order of work is in [28](./28-agent-experience.md). The goal is an agent chat whose transcript scrolls and renders correctly while replies stream. Erbium already has the message surfaces; the scroll behavior and the pieces that render an agent's work come next.

## References

| Source | Revision | What it contributes |
| --- | --- | --- |
| `/Volumes/AlirezaDev/Codes/Packages/ui` | `968d8cb9d`, `@shadcn/react` 0.3.1 | Message Scroller primitive and docs, Trace, styled chat parts |
| `.../Codes/Packages/chatbot-template` | `4106041` | A working AI SDK chat built from those parts |
| `.../Codes/Packages/coss` | `106c20b6` | Chat between people, a scroll hook, a token composer |
| `.../Codes/Chat/opencode` (MIT) | `907b3bc518`, `packages/session-ui` | A coding agent session: timeline, tool rows, docks, prompt input |
| <https://ui.shadcn.com/docs/ai-elements/base/chat> | read 2026-11-27 | Composition, plus the Message Scroller, Tool and Reasoning pages |
| `.../Codes/Chat/t3code` (MIT) | `2292cca56a`, `apps/web` | A larger agent client: work log, scroll follow, composer states |
| `.../Codes/Chat/pierre` | see [11](./11-files-and-session-ui.md) | Markdown, code, diff and file rendering |
| `.../Codes/Fullstack/elavie` | `8c6101488`, `apps/generate/web`, `packages/ui/{web,composer}` | Our earlier agent client: turn projection, part registry, tool cards, steering queue |
| `apps/website` | `4d9611b7` | Erbium's own chat: transcript, outline, live turn handed to the saved one |

## Where Erbium stands

| Concern | State |
| --- | --- |
| Message, Bubble, Marker, Attachment | Shipped |
| Questionnaire | Shipped, on `@shadcn/react/questionnaire` |
| Streaming Markdown | Shipped: `StreamingResponse`, fed by the app's AI client (`useChat`). `useTextStream` was removed 2026-12-03 |
| Code, diff and file blocks | Shipped |
| Message Scroller | Shipped on `@shadcn/react` 0.3.1. Rows no longer skip rendering; the other defects below remain |
| Transcript outline | Website composition (`PromptOutline`) of the Table of Contents rail and preview |
| Reasoning and tool steps (Trace) | Shipped as the `trace` block, ported from shadcn; the website renders thinking and tool calls with it. The headless open-state layer and `TraceOutput` are not built |
| Rendering a list of message parts | Website composition over TanStack AI `UIMessage` parts (`ReplyTurn`); not shared yet |
| Composer | Website uses the shared headless composer and styled block, one mounted instance for new and existing chats. Drafts, queue and requests are [open](./28-agent-experience.md). |
| Loading, message actions, retry | Missing in the website ([28](./28-agent-experience.md): B, C) |
| Question, permission and queue docks | Missing as compositions |

## Message Scroller defects

Measured 2026-11-27 in headless Chromium, on a test page that used the `@shadcn/react` primitive with the layout rules of Erbium's styled parts copied into plain CSS. The viewport was 600px tall, and rows had uneven heights.

| Scenario | Measured | Cause |
| --- | --- | --- |
| `scrollToMessage` to a distant row, first call | Off by up to 2,232px; the second call lands | `content-visibility` |
| Open with `defaultScrollPosition="last-anchor"` | The anchor is 456px above the view, expected 64px below its top | `content-visibility` |
| Prepend history | The reading position moves 128–168px (0px at the very top with native scroll anchoring) | `content-visibility` |
| Prepend history below a persistent "load earlier" row | Jumps 2,100–2,700px, with or without `content-visibility` | Primitive |
| Sideways wheel over a code block, or a downward wheel at the bottom | Following stops: 720px behind after 30 new lines | Primitive, with `autoScroll` |
| Open a 500px disclosure while at the bottom | Its button moves 500px, off the top | Primitive, with `autoScroll` |
| Hold the pointer to select text while a reply grows | The held line moves 360px | Primitive, with `autoScroll` |
| Streamed growth | 20 of 20 updates painted one frame behind (24px) | Primitive |
| An anchored row appended while reading history | The reader is moved to it | By design |

With `content-visibility` turned off, jumps landed at 0px, `last-anchor` opened at 64px, and prepending without the extra row moved nothing.

Causes, by source. Line numbers for the primitive refer to `packages/react/src/message-scroller/` in the shadcn checkout.

- **`content-visibility`:** `packages/ui/src/components/message-scroller.tsx:64` sets `content-visibility: auto` with a 10rem estimate on every row, so positions are computed from estimates. shadcn's styled component has the same rule.
- **"Load earlier" row:** `use-message-scroller-controller.ts:429` detects a prepend only when the previous first row has moved. A row that stays first hides the prepend, and the new rows are treated as appended.
- **Follow release:** `userScrollIntent` (`:716`) runs for every wheel and touch move on the viewport, whatever its direction or target. When the viewport does not move, nothing re-arms following.
- **Disclosure:** `handleResize` (`:581`) scrolls to the end for any growth while following.
- **Selection:** no pointer or selection handling.
- **Frame lag:** the resize observer defers scrolling to the next animation frame, to avoid a resize loop error from the tail spacer.

Not tested: the styled component itself, real Safari (imitated with `overflow-anchor: none`), touch devices, window resizing, late image loading, and the cost of removing `content-visibility`. How far a jump misses depends on how much row heights differ from the estimate.

## Scrolling compared

| Concern | shadcn primitive | coss `useChatScroll` | OpenCode |
| --- | --- | --- | --- |
| Release following | Any wheel, touch or scroll key; scrollbar drag | More than 64px from the bottom | User gestures only; upward wheel; nested scrollers excluded until their edge |
| Turn anchoring | Yes, with a peek of the previous turn | No | None found; it follows the bottom |
| Older history | One correction when the first row moves | None | Holds a visible row, corrected over several frames |
| Jump to message | `scrollToMessage`, queued until rows mount | `scrollIntoView` in the demo | Virtualizer index and URL hash; loads older pages until found |
| Long transcripts | `content-visibility` in the styled component | Nothing | TanStack Virtual |
| Composer height | Follows viewport resizes while following | Observes the viewport | Observes the dock and keeps the bottom |
| Per-session state | None | Pause and reset | Caches row sizes and open tools for 16 sessions |

## OpenCode session UI

Paths are relative to the OpenCode checkout. OpenCode is Solid, so these are behaviors to reproduce, not code to copy.

### Timeline model

`packages/app/src/pages/session/timeline/rows.ts` flattens messages into one list of rows, grouped into turns (a user message and its replies). Row kinds: turn gap, comment strip, user message, divider (compaction or interrupted), assistant part, thinking, retry, changed-file summary and error.

- Consecutive `read`, `glob`, `grep` and `list` calls collapse into one "Gathering context" row with counts (`groupParts`, `ContextToolGroup`).
- Empty text and reasoning are skipped. Reasoning can be hidden by a setting, and the thinking row then shows a heading taken from it.
- Pending questions are left out of the transcript and shown in the dock.
- The thinking row shows only for the active turn while it is busy. The file summary shows after the turn finishes.
- Row keys are stable, so a row keeps its identity while its content streams.

### Scrolling

Files: `ui/src/hooks/create-auto-scroll.tsx`, `app/src/pages/session.tsx`, `timeline/message-timeline.tsx` and `use-session-hash-scroll.ts`.

- A scroll event counts as the reader's only within 250ms of a wheel, touch, pointer or scroll key. The hook also ignores the scroll events its own writes cause.
- A wheel or touch inside a nested `[data-scrollable]` region counts only when it would pass that region's edge.
- A click that leaves text selected pauses following.
- Following runs from a resize observer, before paint. `overflow-anchor` is off.
- Older history loads within 200px of the top, and keeps loading while the transcript is too short to scroll.
- While history loads, the first visible row is held in place until it stays still for 30 frames, at most 180.
- The jump button appears only after more than one viewport, and at least 400px, from the bottom.
- Commands step to the previous and next user message. `session-ui` also ships a `MessageNav` list.
- A row that changes by more than the viewport keeps the visible rows mounted for two frames.
- Virtualization needs care: the repository patches `@tanstack/virtual-core` 3.17.3 for end padding and offset clamping.

Not verified: whether OpenCode keeps a disclosure button in place when it is opened at the bottom, or stops following during a selection drag. Neither app was run for this review.

### Tool and reply rendering

Files: `session-ui/src/components/message-part.tsx`, `basic-tool.tsx`, `part-default-open.ts`, `tool-error-card.tsx`, `session-retry.tsx` and `markdown-stream.ts`.

- A registry maps each part type and tool name to a renderer, with a generic fallback showing the tool name and up to three arguments.
- A pending tool shimmers its title and cannot be opened unless the tool allows it.
- Heavy bodies mount a frame after opening. Bodies open at load mount one per frame, from the bottom up.
- Shell and edit output open according to user preferences; edits that only delete stay closed.
- Open state is controlled and keyed by part ID, so it survives virtualization.
- Failed calls use an error card. Retries show the message, a countdown and the attempt number. Session errors unwrap provider JSON.
- The last text part carries copy, agent, model, duration and "interrupted".
- Text arriving in bursts over 512 characters is revealed in steps every 24ms, breaking at punctuation. Nothing in Erbium paces bursts; `StreamingResponse` shows the text it is given.
- Streaming Markdown is split into settled and live blocks. `StreamingResponse` already covers this through Pierre.

### Composer region

Files: `app/src/pages/session/composer/` and `session-ui/src/v2/components/prompt-input/`.

- The region sits below the transcript and stacks question, permission, to-do, revert and follow-up docks around the prompt.
- The prompt is hidden while a question or permission is pending.
- Permission choices are deny, allow always and allow once.
- Question answers are cached per request, and the dock can be minimized.
- A setting queues follow-ups sent while the agent is busy, to be edited or sent later.
- The prompt input has history on the arrow keys, a shell mode, mentions and command suggestions, image attachments, file comments as context, and stop.

## t3code: what is worth keeping

Read from source in `apps/web/src/components/chat` and `packages/client-runtime/src/work-log`; the app was not run. Its components depend on t3code's data model, translation, themes and LegendList (which it patches), so port the behavior and layout ideas. Keep the MIT notice with any copied code.

Names below are file names in the first folder unless a path says otherwise.

### Take with the core plan

| Primitive | Source | Keep |
| --- | --- | --- |
| Follow state | `timelineViewport.ts` | Pure following and released states, fed by one signal for wheel, touch, scrollbar, key and command input |
| Disclosure hold | `preserveDisclosurePosition` in `MessagesTimeline.tsx` | Anchor the pressed row before it opens, unless a live reply is being followed |
| Settle after a jump | `settleListScroll` in `useTimelinePositionRestore.ts` | Correct until still for two frames, at most 60; reader input cancels |
| Position per thread | `timelineScrollAnchoring.ts` | Row ID, offset in the row, at-end flag and open disclosures, for 100 threads |
| Selection hold | `useSelectedTimelineRowIds` | Keep selected rows mounted; needed only with virtualization |
| Work log row | `WorkLog.tsx` | Icon, one-line label and trailing slot; only the header toggles, so details stay selectable |
| Live step | `LiveActivityRow` in `TimelineWorkGroupRows.tsx` | One row showing the current step, shimmering only while visible, with a failed state |
| Output pane | `WorkLogDetails`, `CommandOutputPanel.tsx` | Bounded height, follows the end until scrolled away, loading, empty, error and truncated states |
| Tool call body | `V2ItemInspector.tsx`, `ShellCommandBlock.tsx` | Command, arguments, output and exit code; plain text first, highlighted in place |
| Summary label | `work-log/presentation.ts`, `commandLabel.ts` | One sentence per call or group, with failure marked; copy the idea, not the 1,500-line command parser |
| Inline approval | `TimelinePendingApprovalRow.tsx` | The request in the work log, with provider-defined choices, extra ones in a menu, and a can't-reply state |
| Question card | `ComposerPendingUserInputPanel.tsx` | Number keys, single choice advances, custom answer, collapse; compare with Questionnaire |
| Divider | `TimelineSystemDivider.tsx` | Labelled rule with detail, error tone and an optional action; extend Marker |
| Jump to latest | `ScrollToEndButton` | Names what waits below; pressing it does not take focus |
| Folded message | `CollapsibleUserMessageBody`, `useTallEnoughToFold.ts` | Fold only content at least twice the folded height |
| Elapsed time | `AgentElapsed.tsx`, `lib/tickTextContent.ts` | One shared timer writing text without re-rendering |
| Announcements | `ThreadActivityAnnouncer.tsx`, `turnDetailAnnouncement.ts` | Separate polite regions for status and detail, paced by text length |

Also keep these rules:

- Rows are derived from data and keep their identity while unchanged. A streaming update replaces only its own row (`computeStableMessagesTimelineRows`).
- A finished turn folds its work and leaves the reply; an interrupted turn stays open.
- A request that arrives while the reader is typing is held until 1.5s of idle time, so a keystroke cannot answer it (`composerTypingGuard.ts`).
- Stop has pending, confirmed and timed-out states.
- Messages show before the server confirms them, and reconcile by ID.

### Take later

| Primitive | Source | When |
| --- | --- | --- |
| Follow-up queue | `QueuedRunsControl.tsx` | Composer docks: send now, edit, cancel |
| Notice stack | `ComposerBanner.tsx`, `ComposerBannerStack.tsx` | Fixed order above the composer |
| Command menu | `ComposerCommandMenu.tsx` | Mentions and commands, on Autocomplete |
| Prompt history | `composerPromptHistory.ts` | With the composer; skip automated messages |
| Draft stash | `useComposerStash.ts` | After drafts persist |
| Plan card | `ProposedPlanCard.tsx` | Plan mode: collapse, copy, download |
| Turn minimap | `TimelineMinimap.tsx` | After previous and next message commands |
| Find in thread | `threadFind.ts`, `threadFindHighlights.ts` | Long threads; CSS highlights, opens folds |
| Quote a selection | `AssistantSelectionToolbar.tsx` | When the composer accepts context chips |
| Page keys | `pageScrollController.ts` | Page Up and Down scroll from the composer |
| Diff counts | `DiffStatLabel.tsx` | Changed-file summary |
| Fresh turn anchor | `observeTimelineRun` | A queued turn anchors when it starts running |

### Skip

- Product features: workspaces and branches, worktree setup, pull requests, issues, terminals, previews, devices, provider and model pickers, usage limits, voice, guest sharing, subagent lineage, automations and MCP apps.
- The large files (`ChatView`, `ChatComposer`, `MessagesTimeline.logic`): they join those features together.
- The full t3code prompt implementation. Inline references are now required. Use [the shared editor plan](./26-composer.md).
- The Markdown renderer, code highlighter and file icons: `StreamingResponse` and the existing blocks cover them.
- Base UI wrappers in `components/ui`: Erbium has its own.

## Elavie: what we built before

Read from source on 2026-12-03; the app was not run. Elavie's chat is built on its own durable transport (Xenonite) and a fork of AI Elements in `packages/ui/web/src/blocks/ai-elements` (about 9,500 lines). The session feature in `apps/generate/web/src/features/sessions` is about 9,200 lines more. What recurs there, and in the website, is what Erbium should own.

| Elavie piece | Where | Verdict |
| --- | --- | --- |
| Turn projection: messages into user-led turns, each reused while its revision is unchanged, plus navigation items | `transcript/projection.ts` | Keep as pure core. The website builds the same list by hand for its outline |
| Transcript viewport with five modes: initializing, restoring, following end, anchoring a new turn, reading history; `onInitialLayoutStable`; restore per session | `ai-elements/transcript` | Keep the modes as the follow state of the scroller rebuild. Drop its `content-visibility` on settled turns, the bug we removed |
| Minimap rail on turns | `TranscriptMinimap` on `TocRail` | Already rebuilt as the website's `PromptOutline`. Built twice, so share it |
| Part classification, call and result joined by ID, `isPartVisible`, raw fallback | `rendering/core/part.ts` | Keep as core. Pass renderers as props, not through the module-level `registerPartRenderer` |
| Tool view: one state union for streaming input, running, approval, done, failed and denied | `rendering/core/tool.ts` | Keep the union; it matches the AI SDK table below |
| Tool titles, a one-line subtitle from `command`, `path`, `query`…, inputs hidden when the subtitle says it all | `rendering/core/tool-metadata.ts` | Keep the idea as renderer options; the names belong to the app |
| Disclosure that opens while a call runs and yields once the reader toggles it | `ToolPart`, `ReasoningPart` | Keep as one rule shared by every step |
| Tool, ToolGroup with counts, ToolErrorCard, Reasoning, ChainOfThought, Task, Plan, ResearchProgress | `ai-elements` | Five overlapping shapes for one idea. Build one Trace instead |
| Approval card | `ToolApprovalCard` | Keep. Its warning colours are ad hoc; use tokens |
| Turn activity: connecting, waiting, thinking, streaming, settling, complete, error; "Responded in 4.2s" | `turn-activity.tsx` | Keep the statuses and the elapsed label. The stages are shown by `Matrix`, built from zero |
| Message actions (retry, edit, copy, download) shown once a reply finishes; branch navigator "2 / 3" | `message-actions.tsx`, `session-branch-navigator.tsx` | Keep |
| Follow-up suggestions | `follow-ups.tsx` | Keep |
| Steering queue: queue while busy, steer at a step boundary or interrupt, reorder and edit | `@erbium/composer` | Keep the model, later; see Composer docks |
| Optimistic message replaced by its durable ID, kept mounted by an index key | `session-transcript.tsx` | Replace with client IDs, as the website does: the prompt and reply IDs are made before sending, so no row remounts |
| Lifecycle machine (xstate) with tags such as `retainPrompt` and `hideFollowUps` | `session-lifecycle-machine.ts` | App concern. The status union is enough for the UI |
| Tiptap composer, mentions, stash, voice, prompt enhancing, border beam | `@erbium/composer` | Use Tiptap for text and references. Defer voice and optional enhancements. |

Lessons from the website chat:

- Streaming broke three things that are each a primitive's job: rows skipping rendering, the outline's end rule, and a blank frame when the saved turn replaced the live one. Fixed in `c48bf2be` and `b05d163c`.
- A row needed both a message ID and an element ID for the outline. A shared transcript should give each turn its target from its ID.
- The live turn shows until the saved chat includes it, keyed by IDs the client made. Document this as the way to hand off a live turn.

## Ideas from the other references

- **shadcn Trace:** one list of steps for reasoning and tools. A running, failed or denied call is a line; a call awaiting approval is an item with Approve and Deny. Reasoning is open while it runs, unless the reader chose otherwise (`open ?? running`). Duration comes from server metadata.
- **Chatbot template:** group consecutive steps into one Trace, join adjacent text parts, show sources and actions after streaming, and pin a pending question to the bottom of the scroll area.
- **coss:** pause following while an overlay is open, and collapse very long messages. Its composer is the reference if mentions need a token editor.

| Tool part state | Shown as |
| --- | --- |
| `input-streaming`, `input-available` | Running; failed if the chat has stopped |
| `approval-requested` | Approve and Deny |
| `approval-responded` | Running if approved, otherwise denied |
| `output-available` | Done |
| `output-error` | Failed |
| `output-denied` | Denied |

A tool the user answers in the interface stays `input-available` after the stream stops. Show it as waiting, not failed.

## Primitives to build

By layer, following [19](./19-erbium-ui-react.md): behaviour in `@erbium-ui/react`, thin styled parts in `packages/ui/src/components`, one-file compositions in `blocks`.

| Layer | Primitive | Covers |
| --- | --- | --- |
| `@erbium-ui/react/message-parts` (core) | Helpers over TanStack AI `UIMessage` parts: `turnsOf`, `segmentsOf`, `isPartVisible`, `toolStatus` | Groups messages into turns and consecutive thinking and tool calls into one trace; one tool status from a call's `state` and its result. TanStack AI folds the events, so Erbium does not |
| `@erbium-ui/react/transcript` (core) | `projectTurns`, `turnStatus`, outline entries from turns | Stable turn identity while a reply streams; feeds the outline and previous and next commands |
| `@erbium-ui/react/message-scroller` | Follow state, anchoring, settle, disclosure and selection hold, restore | Plan section 1; Elavie's five modes |
| `@erbium-ui/react/trace` | Open state per step: open while running, the reader's choice after a toggle, keyed by step ID | Survives remounts; one rule for tools and reasoning |
| `@erbium-ui/react/elapsed` | One shared timer writing text without re-rendering | Running steps and "Responded in" labels |
| `@erbium-ui/react/composer` | Scoped drafts, submission decisions and receipts. Editor handles Enter and IME. The session owns recall, Stop and held requests. | Plan section 4 |
| Block | `trace`, ported from shadcn's Base UI Trace onto Erbium parts (`RotatingChevron`, Collapsible, Shimmer) | Tools, reasoning, tasks and plans; docs and showcases follow shadcn's |
| Component | `TraceOutput` | Bounded pane that follows its end; loading, empty, error and truncated states; holds code, diff or file blocks |
| Component | `Approval` | Request text, provider choices (allow once, allow always, deny), answered and can't-reply states |
| Component | `TurnStatus` | The status union with an elapsed label, announced politely |
| Component | `MessageActions`, `MessageAction` | Icon buttons with tooltips, shown once a reply finishes; the branch navigator composes them |
| Component | `Composer` parts | Compose the shared Tiptap surface, attachments and submit or stop controls |
| Component | `FollowUps` | Suggestions after a reply; a click fills or sends the prompt |
| Block | `transcript` | Scroller, turns, the outline (promoted from `PromptOutline`) and jump to latest |
| Block | `message-parts` | Renders ordered parts with a renderer per part and per tool, passed as props, and a raw fallback |
| Block | `composer-docks` | Question, permission and queue docks stacked over the composer |

Order: the part helpers first, lifted from the website's `ReplyTurn` and chat page, since everything renders parts. Then Trace with the scroller's disclosure hold, because opening a step at the bottom is the first place that defect shows. Then `message-parts`, message actions and turn status, the composer, the transcript block, and the docks. The session showcase comes last and proves the set.

## Plan

In order. The application owns messages, transport, persistence and permissions throughout.

### 1. Scroller

- [ ] Turn the measured scenarios into real-browser tests that fail today.
- [ ] Until the primitive is fixed, keep "load earlier" outside the viewport, as the Load Earlier History example does, and stop suggesting it as a row in the Message Scroller docs.
- [ ] Rebuild the behavior as `@erbium-ui/react/message-scroller` (edge cases and proposed API in [29](./29-message-scroller.md)), following [19](./19-erbium-ui-react.md) (the styled component still wraps `@shadcn/react/message-scroller`), with follow state in `core.ts` as t3code's `timelineViewport.ts` does:
  - release following only on vertical movement away from the end, ignoring nested scrollers until their edge;
  - hold still during a selection drag, and keep a pressed disclosure in place;
  - follow in the same frame as the growth;
  - detect a prepend behind rows that stay put, and correct until the layout settles;
  - keep turn anchoring, jumps and visibility, and let the app choose which turns anchor;
  - keep the bottom when the composer or dock changes height.
- [ ] Later: restore a position per thread, load older history into a short transcript, and virtualize only after a measured need.

### 2. Trace

The `trace` block ships; what remains:

- [ ] Headless open state and status, and Reasoning and Tool compositions covering the states above.
- [ ] Controlled open state keyed by part ID, with per-tool default-open preferences.
- [ ] Show pending, running, completed and failed states, summaries, duration and actions.
- [ ] Reuse code, file and diff blocks for output. Cover streaming, cancellation, errors and grouped calls.
- [ ] Mount heavy output only when opened.
- [ ] Give output a bounded pane that follows its end, and announce step changes to screen readers.

### 3. Message parts and turns

- [ ] A block that renders ordered text, reasoning, tool, source and file parts, with a renderer per tool and a generic fallback. Decide the part shape first.
- [ ] Group consecutive steps; hide empty parts.
- [ ] Add thinking, retry, interrupted and error states to the Message compositions.
- [ ] Show actions and metadata once a reply finishes, and a changed-file summary using [11](./11-files-and-session-ui.md).
- [ ] Decide whether `StreamingResponse` should pace large bursts.

### 4. Composer

Start with the [existing pieces](./26-composer.md#current-implementation) and follow the [composer build order](./26-composer.md#primitives-to-build-in-order). Use the same [Tiptap composer as task and document comments](./26-composer.md#composer-surfaces). Add agent controls in the chat dock. The session supplies scope, capabilities, permissions and delivery receipts. The composer coordinates the draft with the existing attachment manager.

- [ ] Let transcript suggestions fill the current draft without submitting.
- [ ] Exercise queue, question and approval docks against one scoped provider. Keep attachment ownership with the suspended draft when an answer takes focus.

### 5. Docks and navigation

- [ ] Compose question (Questionnaire) and permission docks that hide the prompt while pending and keep partial answers.
- [ ] Hold a request that arrives while the reader is typing until they pause.
- [ ] Compose a follow-up queue and a to-do list.
- [ ] Jump to latest after a distance threshold, previous and next message commands, and a message navigator.

### 6. Showcase

- [ ] Build a full session showcase before deciding whether a dedicated session package is needed.

## Decisions to make

- **Where the scroller lives:** [19](./19-erbium-ui-react.md) does not list it. Rebuilding it in `@erbium-ui/react` is recommended over patching or waiting for upstream, and adds a real-browser test environment.
- **Default reading position:** anchor each new turn near the top (shadcn), follow the bottom (OpenCode), or anchor first and follow the end once reasoning or tool work starts (t3code, `shouldReleaseTimelineAnchorForToolActivity`). Support the first two; choose the showcase default.
- **Part shape:** decided 2026-12-03: TanStack AI with its Effect integration (`/Volumes/AlirezaDev/Codes/agents/ai`, `@tanstack/ai-effect`). The server runs `AI.chat`, an Effect `Stream` whose tools are Effects given services by a Layer, and `withPersistence` saves the thread. The client reads it with `useChat`, whose `UIMessage` parts (`text`, `thinking`, `tool-call`, `tool-result` and more) are what Erbium renders. The wire is AG-UI events, but TanStack AI owns the fold, so Erbium does not consume AG-UI directly. Tool states follow TanStack AI's `ToolCallState` (`awaiting-input`, `input-streaming`, `input-complete`, `approval-requested`, `approval-responded`, `complete`, `error`); the AI SDK table above is reference only.
- **Website:** runs on this stack since 2026-12-03, with a scripted `fakeText` model and two Effect server tools, so it needs no API key.
- **Approval placement:** inline in the work log (t3code, shadcn) or in a dock that replaces the prompt (OpenCode). t3code docks questions and puts approvals inline.

## Not planned

Reactions, read receipts, member lists and focused replies serve chat between people. Revisit them only for a product that needs them.

## Validation

Check long transcripts, streaming, keyboard access, screen-reader announcements (a log that waits for the finished reply), RTL, light and dark, text zoom, touch devices and real Safari. Verify with tests and checks (`AGENTS.md`); the user reviews visual changes.
