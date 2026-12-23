# 20 — Chat experience: scrolling and rendering

Reviewed 2026-11-27; Elavie and the website chat added 2026-12-03; the scroller rebuild recorded 2026-12-18. The order of work is in [28](./28-agent-experience.md). The goal is an agent chat whose transcript scrolls and renders correctly while replies stream. Erbium already has the message surfaces; the scroll behavior and the pieces that render an agent's work come next.

## References

| Source | Revision | What it contributes |
| --- | --- | --- |
| `/Volumes/AlirezaDev/Codes/Packages/ui` | `785028269`, `@shadcn/react` 0.3.1 | Trace and styled chat parts; AI Elements patterns are compositions over those primitives; the Message Scroller we replaced |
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
| Message Scroller | Shipped on `@erbium-ui/react/message-scroller` (0.11.0); the router binding is in the styled wrapper. See [Transcript scrolling](#transcript-scrolling) |
| Transcript outline | Website composition (`PromptOutline`) of the Table of Contents rail and preview |
| Reasoning and tool steps (Trace) | Shipped as the `trace` block, ported from shadcn; the website renders thinking and tool calls with it. The headless open-state layer and `TraceOutput` are not built |
| Rendering a list of message parts | Website composition over TanStack AI `UIMessage` parts (`ReplyTurn`); not shared yet |
| Composer | Website uses the shared headless composer and styled block, one mounted instance for new and existing chats. It keeps drafts, one stashed prompt and a queue with steering. Requests are not wired yet ([28](./28-agent-experience.md)). |
| Message actions | `MessageActions` and `MessageAction` in `components/message`, shown once a reply finishes; the website has Copy and Retry |
| Loading, failed and stopped replies, edit | Missing in the website ([28](./28-agent-experience.md): B, C2, C3) |
| Question, permission, plan and queue docks | Shown in the composer's [session](../packages/showcase/src/composer/variants/session.tsx) and [follow-ups](../packages/showcase/src/composer/variants/follow-ups.tsx) examples; the website has the queue |
| Suggestions, follow-ups, model picker and context meter | The website only has the old starter buttons filtered by typed text. Shadcn's suggestion and model selector are compositions; Elavie's are richer references. Build `Suggestions`/`FollowUps`, `ModelPicker`/`AgentOptions` and wire `ContextMeter` in [28](./28-agent-experience.md#4-composer-identity-suggestions-and-model-selection) |

## Transcript scrolling

Built in `packages/react/src/message-scroller/`: geometry in `core.ts`, the DOM controller in `controller.ts` (modes following, anchored, reading, restoring), parts and hooks in `parts.tsx`. The styled wrapper in `packages/ui/src/components/message-scroller.tsx` adds TanStack Router restoration. Behaviour is documented on the [styled](../packages/content/components/message-scroller/index.md) and [headless](../packages/content/react/message-scroller.md) pages, and covered by `message-scroller.test.tsx` against a fake layout.

### References

Surveyed 2026-12-17 by scanning every repo under `/Volumes/AlirezaDev/Codes/{agents,Chat}` and Elavie for follow state, anchoring, gesture handling and observers (1,569 files in 169 repos; 144 hand-written follow implementations). These were the strongest; read them before changing the controller.

| Repo | File | Read it for |
| --- | --- | --- |
| chat-ui | `Chat/chat-ui/src/lib/utils/scroll/stickToBottom.ts`, `chatScroll.svelte.ts` | Gesture attribution, Safari clamps, its own spring, reservation bound to a turn's position |
| opencode | `Chat/opencode/packages/app/src/session/timeline/machine.ts` | A pure transition function; momentum, zoom slack, a revealed tool call keeping its top |
| onyx | `agents/onyx/web/src/lib/chatScroll/components/ChatScrollContainer.tsx` | Following, reading and gliding modes; `min-height` reservation; composer clearance; saving only after placement |
| pi-mono | `Chat/pi-mono/apps/p2/src/web/use-chat-scroll.ts` | Native versus manual scroll anchoring, WebKit momentum, skipping no-op writes |
| penguin-harness | `agents/penguin-harness/packages/web/src/features/chat/stream-follow.ts` | Leaving and rejoining as separate judgements; holding during a menu and catching up |
| CopilotKit | `Chat/CopilotKit/packages/react-core/src/v2/hooks/use-pin-to-send.ts` | `pin-to-bottom`, `pin-to-send` and `none`; spacer bookkeeping; StrictMode |
| hermes-agent | `Chat/hermes-agent/apps/desktop/src/components/assistant-ui/thread/list.tsx` | Prepend anchors, settle loops, session switches |
| use-stick-to-bottom | `Chat/use-stick-to-bottom/src/useStickToBottom.ts` | Direction-aware release, selection release, 70px rejoin |
| t3code | `Chat/t3code/apps/web/src/components/chat/timelineViewport.ts`, `timelineScrollAnchoring.ts` | Follow state fed by one input signal; position per thread with open disclosures |
| Elavie | `Fullstack/elavie/packages/ui/web/src/blocks/ai-elements/transcript` | What not to repeat: three transcript components, a button with its own observers, timers instead of events |

### Decisions that shape it

- **Only the reader's movement toward the start leaves following.** Downward wheel, End and clicks at the end keep following; returning within 80px (`scrollEndThreshold`) follows again.
- **A new anchor row is a new turn.** It is held near the top with a 64px peek and room reserved by a spacer; once the reply fills the view, the scroller follows. There is no option to stay at the anchor.
- **The browser's own moves are not the reader's.** An unattributed upward scroll that lands at the end, or comes within 150ms of a resize, is put back; otherwise it counts (find in page, assistive technology).
- **The reader's place is held, not guessed.** Selections, disclosure triggers (`[aria-expanded]`, `summary`), prepends and growth above keep the row in place. `overflow-anchor` is off.
- **Routers plug in through `restoreScrollTop`.** Only `packages/ui` knows TanStack Router. A restore holds until the reader acts, and follows when it lands at the end.
- **Replacing every row opens a new conversation.** The website switches threads without remounting; the scroller reopens and re-reads the restore.
- **Rows render in full.** No `content-visibility`, no virtualization until a measured need.
- **Row ids must outlive a reply.** A new `messageId` reads as a new row. `ai-persistence` merges stored messages by id (`agents/ai/packages/ai-persistence/src/middleware.ts:2460`), so prompt ids survive a reload, but a replay can build the assistant message under a new id (`ai-client/src/chat-client.ts:510`). Key rows by the prompt id, as the website does (`${prompt.id}-reply`); the transcript block has to keep this rule.

### Open questions

- **Re-anchor on Retry and Edit.** chat-ui anchors on send, edit and regenerate. `reload` keeps the prompt id, so no turn anchors and a reader who pressed Retry further up is not taken to the new reply. Candidate: an `anchor(messageId)` command on `useMessageScroller`, called by Retry, Edit and branch switching.
- **Resumed replies must not anchor.** Answering a question or an approval resumes the same turn (TanStack AI interrupts). If the answer renders as a `scrollAnchor` row, a following reader is pulled back to the turn's top. The `message-parts` and `transcript` blocks should mark only rows that start a run.
- **Someone else's turn while reading.** Any new anchor moves the reader today. For group chat, decide whether only the reader's own sends anchor ([28](./28-agent-experience.md#scrolling) expects a reader in earlier history to stay put).
- **A composer that floats over the transcript.** "At the end" would have to exclude it (onyx, opencode). Read the viewport's `scroll-padding-bottom` rather than add a prop.
- **Which visit restores a place.** Router keys positions by history entry, so reopening a thread from the sidebar starts fresh; Elavie keyed by path (`getThreadAwareScrollKey`). Decide whether the wrapper offers both.
- **Smooth jumps to a moving end.** Native smooth scrolling cannot be retargeted, so a jump catches up when it ends. chat-ui and penguin use their own spring; build one only if the browser checks show a hitch.
- **Router regression.** Elavie replaced Router's element restoration after `router-core` 1.171.4 reset element positions (`scrollToTopSelectors`, `apps/plan/web/src/utils/scroll-restoration.ts`). We are on 1.172.0; confirm in the reload check.
- **Edge swipes.** A swipe from the screen edge that opens a drawer should not count as scrolling (chat-ui has an option).

## OpenCode session UI

Paths are relative to the OpenCode checkout. OpenCode is Solid, so these are behaviors to reproduce, not code to copy.

### Timeline model

`packages/app/src/pages/session/timeline/rows.ts` flattens messages into one list of rows, grouped into turns (a user message and its replies). Row kinds: turn gap, comment strip, user message, divider (compaction or interrupted), assistant part, thinking, retry, changed-file summary and error.

- Consecutive `read`, `glob`, `grep` and `list` calls collapse into one "Gathering context" row with counts (`groupParts`, `ContextToolGroup`).
- Empty text and reasoning are skipped. Reasoning can be hidden by a setting, and the thinking row then shows a heading taken from it.
- Pending questions are left out of the transcript and shown in the dock.
- The thinking row shows only for the active turn while it is busy. The file summary shows after the turn finishes.
- Row keys are stable, so a row keeps its identity while its content streams.

### Navigation

Files: `app/src/pages/session.tsx`, `timeline/message-timeline.tsx` and `use-session-hash-scroll.ts`. The scroll rules it shares with ours are in [Transcript scrolling](#transcript-scrolling).

- Older history loads within 200px of the top, and keeps loading while the transcript is too short to scroll.
- The jump button appears only after more than one viewport, and at least 400px, from the bottom.
- Commands step to the previous and next user message. `session-ui` also ships a `MessageNav` list.
- Virtualization needs care: the repository patches `@tanstack/virtual-core` 3.17.3 for end padding and offset clamping.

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
| Notice stack | `ComposerBanner.tsx`, `ComposerBannerStack.tsx` | Fixed order above the composer |
| Command menu | `ComposerCommandMenu.tsx` | Mentions and commands, on Autocomplete |
| Prompt history | `composerPromptHistory.ts` | With the composer; skip automated messages |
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
| Transcript viewport with five modes: initializing, restoring, following end, anchoring a new turn, reading history; `onInitialLayoutStable`; restore per session | `ai-elements/transcript` | Done: the scroller's modes, without its `content-visibility` and timers |
| Minimap rail on turns | `TranscriptMinimap` on `TocRail` | Already rebuilt as the website's `PromptOutline`. Built twice, so share it |
| Part classification, call and result joined by ID, `isPartVisible`, raw fallback | `rendering/core/part.ts` | Keep as core. Pass renderers as props, not through the module-level `registerPartRenderer` |
| Tool view: one state union for streaming input, running, approval, done, failed and denied | `rendering/core/tool.ts` | Keep the union; it matches the AI SDK table below |
| Tool titles, a one-line subtitle from `command`, `path`, `query`…, inputs hidden when the subtitle says it all | `rendering/core/tool-metadata.ts` | Keep the idea as renderer options; the names belong to the app |
| Disclosure that opens while a call runs and yields once the reader toggles it | `ToolPart`, `ReasoningPart` | Keep as one rule shared by every step |
| Tool, ToolGroup with counts, ToolErrorCard, Reasoning, ChainOfThought, Task, Plan, ResearchProgress | `ai-elements` | Five overlapping shapes for one idea. Build one Trace instead |
| Approval card | `ToolApprovalCard` | Keep. Its warning colours are ad hoc; use tokens |
| Turn activity: connecting, waiting, thinking, streaming, settling, complete, error; "Responded in 4.2s" | `turn-activity.tsx` | Keep the statuses and the elapsed label. The stages are shown by `Matrix`, built from zero |
| Message actions (retry, edit, copy, download) shown once a reply finishes; branch navigator "2 / 3" | `message-actions.tsx`, `session-branch-navigator.tsx` | Actions done; edit and branches remain ([28](./28-agent-experience.md) C3) |
| Follow-up suggestions | `follow-ups.tsx` | Keep |
| Steering queue: queue while busy, steer at a step boundary or interrupt, reorder and edit | `@erbium/composer` | Done in the composer |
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

## Design rules

What the surveyed clients that work well have in common, for every part of the agent interface:

- **Move the view only when the reader asked.** An explicit command, their own send, or following they did not leave. Overlays, arriving approvals and background runs hold the view instead (coss pauses following while an overlay is open).
- **Hold while the reader acts, then catch up.** penguin holds during its selection menu and catches up on close; the question and approval docks should behave the same way.
- **One source per status.** Elavie's scroll button ran its own observers and disagreed with the scroller (1px against 80px). "Running", elapsed time and "busy" each come from one primitive (`toolStatus`, `elapsed`, `turnStatus`, `isResponseBusy`) that every part reads.
- **Events, not timers.** Elavie guessed a settled layout with 120–1,500ms timers. Use real signals: resize notifications, `scrollend`, Pierre Words' `onAnimationEnd`. This applies to Trace collapsing, "Responded in" labels and showing actions.
- **Stable keys while streaming.** Safari moves the scroll position when nodes are swapped mid-stream. Append blocks with stable keys, as Pierre Words does, and never re-key a part as it completes.
- **One component per job.** Elavie had three transcript components and two copies of a 292-line restorer. Each block here has one owner.

## Primitives to build

By layer, following [19](./19-erbium-ui-react.md): behaviour in `@erbium-ui/react`, thin styled parts in `packages/ui/src/components`, one-file compositions in `blocks`.

| Layer | Primitive | Covers |
| --- | --- | --- |
| `@erbium-ui/react/message-parts` (core) | Helpers over TanStack AI `UIMessage` parts: `turnsOf`, `segmentsOf`, `isPartVisible`, `toolStatus` | Groups messages into turns and consecutive thinking and tool calls into one trace; one tool status from a call's `state` and its result. TanStack AI folds the events, so Erbium does not |
| `@erbium-ui/react/transcript` (core) | `projectTurns`, `turnStatus`, outline entries from turns | Stable turn identity while a reply streams; feeds the outline and previous and next commands |
| `@erbium-ui/react/message-scroller` | Shipped: follow state, anchoring, disclosure and selection hold, restore | [Transcript scrolling](#transcript-scrolling) |
| `@erbium-ui/react` follow core | Following the end and releasing on upward movement, without turns or restore, lifted from the message scroller's controller | `TraceOutput`, tool logs and terminal output, so every streaming pane behaves like the transcript |
| `@erbium-ui/react/trace` | Open state per step: open while running, the reader's choice after a toggle, keyed by step ID | Survives remounts; one rule for tools and reasoning |
| `@erbium-ui/react/elapsed` | One shared timer writing text without re-rendering | Running steps and "Responded in" labels |
| `@erbium-ui/react/composer` | Scoped drafts, submission decisions and receipts. Editor handles Enter and IME. The session owns recall, Stop and held requests. | Plan section 4 |
| Block | `trace`, ported from shadcn's Base UI Trace onto Erbium parts (`RotatingChevron`, Collapsible, Shimmer) | Tools, reasoning, tasks and plans; docs and showcases follow shadcn's |
| Component | `TraceOutput` | Bounded pane that follows its end; loading, empty, error and truncated states; holds code, diff or file blocks |
| Block | `approval` | Shipped; the answered state in the transcript remains |
| Component | `TurnStatus` | The status union with an elapsed label, announced politely |
| Component | `MessageActions`, `MessageAction` | Shipped; the branch navigator will compose them |
| Component | `Composer` parts | Compose the shared Tiptap surface, attachments and submit or stop controls |
| Block | `suggestions` | Empty-chat `Suggestions` and post-reply `FollowUps` share one trigger and selection contract. Selecting fills the draft as one undoable edit and never auto-sends; host supplies the prompts ([28](./28-agent-experience.md#4-composer-identity-suggestions-and-model-selection)) |
| Block | `transcript` | Scroller, turns, the outline (promoted from `PromptOutline`) and jump to latest |
| Block | `message-parts` | Renders ordered parts with a renderer per part and per tool, passed as props, and a raw fallback |

Order: the part helpers first, lifted from the website's `ReplyTurn` and chat page, since everything renders parts. Then Trace on the follow core for its output pane. Then `message-parts`, message actions and turn status, the composer, the transcript block, and the docks. The session showcase comes last and proves the set. Suggestions and follow-ups can land earlier against fixtures; they depend on the composer and editor, not on provider wiring.

## Plan

In order. The application owns messages, transport, persistence and permissions throughout.

### 1. Scroller

- [ ] Check in real browsers: trackpad and touch momentum on macOS and iOS, find in page, Router restore after a reload (and the 1.171.4 regression), the composer changing height, and replies that animate in through Pierre Words.
- [ ] Turn what those checks find into browser tests.
- [ ] Settle the [open questions](#open-questions), starting with re-anchoring on Retry, since the website already has Retry.
- [ ] Extract the follow core for `TraceOutput` before building it.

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

- [ ] Answer a question and an approval from a real run in the website.

### 5. Docks and navigation

- [ ] Keep partial answers when a question is left and reopened.
- [ ] Jump to latest after a distance threshold, previous and next message commands, and a message navigator.

### 6. Showcase

- [ ] Build a full session showcase before deciding whether a dedicated session package is needed.

## Decisions to make

- **Default reading position:** decided 2026-12-18: anchor each new turn near the top, then follow once the reply fills the view; long tool work therefore ends up followed, as t3code's `shouldReleaseTimelineAnchorForToolActivity` intends. `autoScroll` off gives a transcript that never follows.
- **Part shape:** decided 2026-12-03: TanStack AI with its Effect integration (`/Volumes/AlirezaDev/Codes/agents/ai`, `@tanstack/ai-effect`). The server runs `AI.chat`, an Effect `Stream` whose tools are Effects given services by a Layer, and `withPersistence` saves the thread. The client reads it with `useChat`, whose `UIMessage` parts (`text`, `thinking`, `tool-call`, `tool-result` and more) are what Erbium renders. The wire is AG-UI events, but TanStack AI owns the fold, so Erbium does not consume AG-UI directly. Tool states follow TanStack AI's `ToolCallState` (`awaiting-input`, `input-streaming`, `input-complete`, `approval-requested`, `approval-responded`, `complete`, `error`); the AI SDK table above is reference only.
- **Website:** runs on this stack since 2026-12-03, with a scripted `fakeText` model and two Effect server tools, so it needs no API key.
- **Approval placement:** inline in the work log (t3code, shadcn) or in a dock that replaces the prompt (OpenCode). t3code docks questions and puts approvals inline.

## Not planned

Reactions, read receipts, member lists and focused replies serve chat between people. Revisit them only for a product that needs them.

## Validation

Check long transcripts, streaming, keyboard access, screen-reader announcements (a log that waits for the finished reply), RTL, light and dark, text zoom, touch devices and real Safari. Verify with tests and checks (`AGENTS.md`); the user reviews visual changes.
