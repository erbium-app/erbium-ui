# 28 — Agent experience: delivery order

Written 2026-12-17 from a comparison of the website chat with Open WebUI (`1a60bc562`), Elavie (`8c6101488`), OpenCode (`1bd6c99484`) and t3code (`109a18efef`). Reviewed 2026-12-23 against Shadcn AI Elements (`785028269`) and Elavie's model and suggestion surfaces. All were read from source and docs; none was run.

**Start here.** This file orders the work that makes the chat dependable to use every day. Designs and contracts stay in [20](./20-chat-experience.md) (transcript) and [26](./26-composer.md) (composer). Take tasks from the top; a task is done when every "Done when" line holds, has tests, and its box is removed.

## Before a task

- Follow `AGENTS.md`: verify with tests and checks, do not start a dev server or browser. List what the owner has to check by eye.
- For a new component or public API, report the research and agree the parts and API before writing code. Check what Base UI, OpenCode's session UI (`/Volumes/AlirezaDev/Codes/Chat/opencode`) and the existing Erbium parts already do.
- Reusable behaviour goes in `packages/react`, presentation in `packages/ui`; the website supplies storage, transport and copy.

## Where the website stands

The [website](../apps/website/src/components/chat-surface.tsx) shares a composer across new and existing chats. It supports send, Stop, rejoin, streamed replies, outline navigation, attachments, slash commands, Tab completion, local drafts, stash, queue editing and steering. The [request UI](./26-composer.md#questions-and-permissions) still needs a host that accepts answers and decisions.

Starter prompts are the old design: plain outline buttons in a wrapping row, filtered against the draft text with `includes`, and clicking one replaces the editor contents ([`composer-starters.tsx`](../apps/website/src/components/composer-starters.tsx)). The website has no model selection, effort control, real context meter or generated follow-ups. The composer's agent example is the only place with a context meter, and it uses fixed numbers.

## Agent-first architecture

Shadcn's AI Elements now documents 21 patterns, but almost all are compositions over a small registry: `message-scroller`, `message`, `bubble`, `attachment`, `marker`, `questionnaire`, `code-block`, `trace`, plus generic `button`, `input-group`, `dropdown-menu`, `hover-card`, `progress` and `collapsible`. `prompt-input`, `suggestion`, `model-selector`, `context`, `confirmation`, `queue`, `plan`, `task`, `reasoning`, `chain-of-thought`, `tool`, `terminal`, `checkpoint`, `sources`, `inline-citation`, `subagent` and `test-results` have documentation and examples, not separate components.

Erbium already has the equivalent core and some stronger blocks: `MessageScroller`, `Message`, `Bubble`, `Marker`, `Attachment`, `Questionnaire`, `StreamingResponse`, `CodeBlock`, `DiffView`, `FileTree`, `FileView`, `CodePanel`, the `trace`, `approval`, `context-meter` and `composer` blocks, and `MessageActions`. Do not add one primitive per pattern, and do not repeat Elavie's five overlapping shapes for tools, reasoning, tasks and plans.

Build only the missing behaviour and presentation:

| Primitive | Layer | State | Owns | Task |
| --- | --- | --- | --- | --- |
| `message-parts` | Website transcript | App-local | Group session items for display. Evaluate extraction when a second consumer needs it. | [20](./20-chat-experience.md#primitives-to-build) |
| `transcript` | `@erbium-ui/react` core | Need | Stable turn identity, turn status and outline entries | C3, F3 |
| Trace open state | `@erbium-ui/react` core | Need | Open while running, the reader's choice after a toggle, keyed by step ID | K1, K9 |
| Follow core | `@erbium-ui/react` core | Need | Following the end and releasing upward, lifted from the message scroller | K2 |
| `elapsed` | `@erbium-ui/react` core | Need | One shared timer writing text without re-rendering | K2, F4 |
| `Trace` | `packages/ui` block | Shipped | Tool, reasoning, task and plan rows from one component | K1, K9 |
| `TraceOutput` | `packages/ui` component | Need | Bounded output pane that follows its end; loading, empty, error and truncated states | K2 |
| `TurnStatus` | `packages/ui` component | Need | The status union with an elapsed label, announced politely | K2 |
| `Suggestions`, `FollowUps` | `packages/ui` block | Need | Host-supplied prompt triggers for an empty chat and after a reply; one selection contract; no auto-send | F1 |
| `ModelPicker` | `packages/ui` block | Need | Searchable, provider-grouped model choice with availability, capabilities and context size | F2 |
| `AgentOptions` | `packages/ui` block | Need | Reasoning effort and optional service tier, validated against the selected model and saved in the prompt's `data` | F2 |
| `ContextMeter` | `packages/ui` block | Shipped, needs contract | Toolbar meter with usage breakdown, unknown state and limit from the active model | F4 |
| `Composer` | `@erbium-ui/react` + `packages/ui` | Shipped | Draft, session, queue, requests and snapshots; hosts fill its pickers and suggestion actions | F1, F2 |
| `MessageActions` | `packages/ui` component | Shipped | Copy, retry, edit and branch controls; the branch navigator composes it | C2, C3 |

The host (`apps/website`) owns the model catalog, capabilities, availability, policy, tokens, transport, persistence, generated follow-ups and copy. `packages/ui` owns classes, `data-slot` and presentation states, not a built-in provider list. A capability or model absence is a host fact: pass it in, do not hardcode it in the picker.

## Reference behaviour

Take behaviour from these, not code: Elavie's implementations were tangled, and Open WebUI's live in a few very large Svelte files.

| Behaviour | Elavie (`/Volumes/AlirezaDev/Codes/Fullstack/elavie`) | Open WebUI (`/Volumes/AlirezaDev/Codes/Sveltekit/open-webui/src/lib/components`) |
| --- | --- | --- |
| Drafts: debounced save, flush on `pagehide` and hidden tab, cancel on send | `apps/generate/web/src/features/sessions/session-composer.tsx` | `chat/Chat.svelte` `restoreChatInput` |
| Prompt recall | `.../sessions/persistence/composer-history.ts`, `packages/ui/composer/src/hooks/use-composer-history.ts` | — |
| Type anywhere to focus the composer | `packages/ui/composer/src/components/focus-on-typing.tsx` | — |
| First send that survives a reload | `.../sessions/pending-session.ts` | — |
| Message actions and branches | `.../sessions/message-actions.tsx`, `session-branch-navigator.tsx` | `chat/Messages/ResponseMessage.svelte` |
| Keys, paste, touch Enter | `packages/ui/composer/src/hooks/use-composer-hotkeys.ts` | `chat/MessageInput.svelte` |
| Follow-up suggestions | `packages/ui/web/src/blocks/ai-elements/follow-ups.tsx`, `packages/ui/composer/src/components/suggestions.tsx` | — |
| Model and effort selection | `packages/ui/composer/src/components/{model-selector,agent-options}.tsx`, `apps/website/src/blocks/sections/home/model-palette-showcase.astro` | — |

Shadcn's suggestion is a horizontal scrolling row of outline buttons; its model selector is two dropdown menus (provider-grouped models and effort low/medium/high) inside an input group. Keep the small footprint and clear grouping, not their auto-send or minimal capability handling.

OpenCode (`/Volumes/AlirezaDev/Codes/Chat/opencode`, `packages/app/src/composer`) and t3code (`/Volumes/AlirezaDev/Codes/Chat/t3code`, `apps/web/src`, `docs/user`) are the references for the [edge cases](#edge-cases) and [code work](#8-code-work). Their fix history (`git log --grep '^fix'`) is the best list of what breaks.

### Suggestions: replace the starter row

- Remove `ComposerStarters` and the `includes` filter on typed text. Typing edits the prompt; `/` commands, `@` context and Tab completion already own matching. There is no second tier of categories, no live suggestion autocomplete, no number-key shortcuts and no roving tab stop.
- **Empty chat:** `Suggestions` sits under the centered composer. The host supplies three to five prompts that fit the current workspace or agent. On narrow widths they scroll horizontally with a scroll fade; on wide widths they wrap. Each prompt stays short enough to scan in one or two lines. Use quiet outline buttons with native focus order and accessible names.
- **After a reply:** `FollowUps` sits below the latest completed assistant reply, not in the composer or beside older turns. It uses the same trigger styling and interaction, arranged as a short stack or wrapped row that does not compete with message actions. It appears only when suggestions exist, hides while a new run streams, and does not push the transcript when the list is absent.
- **Selecting a prompt** fills the draft as one undoable edit and returns focus to the composer. It never sends. If the draft already has content, offer append, replace or cancel instead of overwriting. Never answer a pending questionnaire or approval implicitly. When generated suggestions are not ready, leave the space absent rather than showing a placeholder list.

### Model selection and agent options: build a compact control

- **`ModelPicker`** is a toolbar control, not a full-screen command palette. Its trigger shows the provider mark and short model name. The popup is grouped by provider, searchable when the catalog is long, marks the selected model, and shows availability with a reason when disabled, plus capabilities and context size. Use the existing `Combobox` and Base UI menu/drawer primitives. On compact widths it opens in a responsive drawer. Do not port Elavie's virtualized 23rem list wholesale; virtualize only if a real catalog needs it.
- **`AgentOptions`** holds reasoning effort and, when the host supplies it, service tier. Show it beside the model picker as one compact control or split trigger. Options come from the selected model, not a fixed low/medium/high list. Changing model revalidates effort, tier and attachments; explain what would be lost before applying defaults. While a reply runs, a change applies to the next prompt and the control says so. Never rewrite an in-flight or queued prompt.
- **Settings travel with the draft and the queued prompt.** Store the active model, effort and tier with the draft's settings; snapshot them into each prompt's `data`. `Composer.Queue` shows them in `detail` and restores them through `onEdit`. The host keeps secrets and enforces policy. The website can wire the picker against a fixture catalog before a provider exists.
- **`ContextMeter`** in the toolbar shows used and limit tokens for the active model. Opening it shows a breakdown (input, output, reasoning, cached where available), marks unknown estimates as unknown, updates its limit on model change, and warns as the limit nears. Do not show fixed numbers as if they were real.
- **Toolbar order:** `Composer.Tools`, `ModelPicker`, `AgentOptions` at the leading edge; `ContextMeter`, `Composer.Submit` at the trailing edge. On narrow widths keep the model trigger visible and let its label truncate; move less important controls into the model popover or overflow menu rather than hiding all agent context.

## 1. Never lose what was typed

- [ ] **A1. Isolate draft storage.** Follow the [draft recovery checks](./26-composer.md#persistence-and-navigation). Verify switching accounts and workspaces, including a new chat without a URL.
- [ ] **A2. A first send survives a reload.** Reloading between Send and the run starting must leave either the chat or the draft. Done when a test covers both sides of that gap without sending twice.

## 2. Show state while things load

- [ ] **B1. Transcript loading state.** While an existing session hydrates, show a [Skeleton](./16-async-states.md) with the real turn layout. Offer retry on failure.
  - Done when: an existing chat shows the skeleton, then the turns in place with no jump; a new chat never shows it; switching back to an already loaded chat shows it at once (cache it, as `chat-preview.tsx` does, or keep the client).
  - The composer stays usable to type while loading; Send waits.
- [ ] **B2. Unknown or failed chat.** Cover a missing chat, a server that restarted mid-run and a dropped connection, each with a message and a way forward.

## 3. Act on messages

- Done when: actions are absent while the reply streams, reachable by keyboard and on touch, and copying a reply gives its Markdown without thinking or tool output.
- [ ] **C2. Failed and stopped replies.** A failed reply offers Retry; a stopped one says so and offers it too. Done when the failed run is replaced, not duplicated, both on screen and after a reload.
- [ ] **C3. Edit a sent prompt**, then branches ("2 / 3") and fork. First confirm that `withPersistence` can truncate or branch a stored thread; write down the answer before building. Edit reuses the composer and keeps the unsent draft.

## 4. Composer identity: suggestions and model selection

These do not wait for a real model. Build them against host fixtures so the website's starter and agent controls are redesigned before provider wiring lands.

- [ ] **F1. Replace starter prompts with `Suggestions` and add `FollowUps`.** Build the shared block from the design above, remove `ComposerStarters`, and move prompt lists into host data.
  - Done when: an empty chat shows `Suggestions` supplied by the host, with no `includes` filtering, no auto-send and no editor suggestion conflict; narrow widths scroll horizontally in RTL and wide widths wrap.
  - Done when: `FollowUps` renders beneath the latest completed reply only when the host supplies prompts, hides while a run streams, and disappears after a new prompt or edit; selecting either surface fills the draft as one undoable edit, returns focus, and asks append/replace/cancel when the draft is not empty.
  - Add showcase states (empty, prompts present, selection with a draft, long prompt, RTL, reduced motion) and docs following the repo's component conventions.

- [ ] **F2. Build `ModelPicker` and `AgentOptions`, and use them in the website composer.** Supply a fixture catalog first so the API is not coupled to a provider.
  - Done when: the picker groups models by provider with marks, searches the catalog, shows selected, unavailable (with reason), capabilities and context size, and works with keyboard and in a compact drawer.
  - Done when: effort and optional service tier update from the selected model; incompatible values are explained before resetting; changes during a running reply show that they apply next turn.
  - Done when: the website toolbar uses both controls, saves the choice with the draft, sends it in each prompt's `data`, shows it on queued rows through `detail`, restores it on queue edit, and keeps older and queued prompts on their original settings.

- [ ] **F4. Wire `ContextMeter` to usage and the active model.** Keep the existing block; upgrade its contract.
  - Done when: the website shows real or scripted run usage against the selected model's limit, opens a breakdown, shows unknown rather than a guessed exact number when usage or limit is missing, updates on model change, and warns near the limit.

## 5. Keep working while the agent does

- [ ] **E1. Keep queued follow-ups through a reload.** They last as long as the page now, and only the open chat sends its own. Decide with A2 whether the server holds them.
- [ ] **E2. Know when a background chat finishes.** Mark a chat in the sidebar while it runs and when it has an unread reply. Lead each row with a [Matrix](../packages/content/components/matrix/index.md), at rest when idle, as in its sidebar example; the chats API has to report live runs first. Safari does not composite animations on SVG children, so check a long list there. Done when the mark clears on open and survives a reload.

## 6. Start and continue faster

- [ ] **F3. Long chats** render the latest turns and load earlier ones on scroll. The scroller already keeps the place when rows are prepended; The chat transcript loader accepts a page limit and a cursor.

## 7. Needs a real model

`Suggestions`, `ModelPicker`, `AgentOptions` and the context meter contract (F1, F2, F4) do not wait for a provider. These do:

- [ ] **F5. Generated follow-up suggestions.** Generate a few prompts beside a completed reply on the server, as titles are ([`titles.server.ts`](../apps/website/src/chat/titles.server.ts)), and render them through `FollowUps`.
  - Done when: generation runs once per completed assistant reply, matches the reply's language, ignores stale or abandoned runs, survives reload with the chat, and a generation failure leaves the reply unchanged and shows no list.
  - Done when: failed, stopped and edited turns do not keep old follow-ups, and a new prompt hides the previous list.
- [ ] **F6. Live model settings and usage.** Replace the scripted agent's fixed model with a provider adapter: send the selected model, effort and tier; return usage for F4; fetch and revalidate provider models, availability and capabilities. Done when a sent prompt, queued prompt and edited queued prompt each use their own snapshotted settings.
- [ ] **F7. Dictation.** Only after the provider path exists. Request the microphone, model listening, paused, awaiting transcription, reviewing, cancelled and failed states; never send partial speech, insert once at a valid range and preserve edits made since. Contracts are in [26](./26-composer.md#media-creation-state).

## 8. Code work

The agent will read, edit and run code. Tasks and their order are in [11](./11-files-and-session-ui.md#4-code-work-in-the-chat). Start them after sections 1–3, since approvals and long tool output build on the same transcript and composer.

## Edge cases

Each was a shipped bug somewhere. Add the line's test with the task it belongs to; a line marked "covered" only needs to stay covered.

### Sending

- [ ] A retry after a lost acknowledgement reuses the message ID only when the payload is identical, so an edited retry is not silently dropped by the server (OpenCode `composer/retry.ts`). (C2, E1)
- [ ] A prompt shows in the transcript at once and reconciles by ID, even if the confirming event never arrives. (B2)
- [ ] A send that fails after the composer cleared puts the draft back without overwriting what was typed since.
- [ ] A new chat whose creation fails or times out leaves no empty chat in the sidebar. (A2)
- [ ] A suggestion click never sends, and a click with a non-empty draft asks append/replace/cancel instead of overwriting; Undo restores the draft in one step. (F1)
- [ ] Choosing a follow-up while an approval or questionnaire is pending answers neither it nor the request. (F1)
- [ ] A follow-up list from an earlier reply never appears beside a failed, stopped, retried or edited turn. (F5)

### Keys and focus

- [ ] Keys owned by an IME (`isComposing`, or `keyCode` 229) never send, accept a suggestion or recall history. Covered for Enter in the preset; check the rest. (D1, D4)
- [ ] Switching chats focuses the composer without stealing focus from a terminal or an open dialog, and keeps each draft's Undo history. (D2, D3)
- [ ] Suggestions are ordinary buttons in tab order; arrow and number keys inside the composer still belong to the editor. (F1)
- [ ] Model and effort menus return focus to their triggers, Escape closes one layer, RTL opens on the correct side, and an IME confirms without changing the model. (F2)

### Paste and files

- [ ] A pasted image keeps its bytes, so a deleted temporary file cannot break the send.
- [ ] The same clipboard image pasted twice attaches once; two large pastes get distinct names.
- [ ] A rejected or broken file does not take an attachment slot.
- [ ] Switching to a model without a capability an attachment needs explains the conflict before changing settings and never silently strips the attachment. (F2)

### Scrolling

- [ ] On send, a reader near the end is brought to the new prompt; one reading earlier history stays put. Today every new anchor moves the reader; see the [open questions](./20-chat-experience.md#open-questions). (F3)
- [ ] Older history loading moves nothing on screen, and a reread of the transcript keeps the history already loaded. (F3)
- [ ] Focusing a row, opening a disclosure or resizing never jumps the view, and tool groups keep their height after a window resize. (C1)
- [ ] Showing or hiding follow-ups never moves the transcript or loses the reader's place; they enter without motion under reduced motion. (F1)

### Agent state

- [ ] Retry, failure and interrupt all end the live state; no spinner outlives its run. (C2)
- [ ] A stopped reply says it was stopped, with its footer after that line. (C2)
- [ ] Pending approvals and questions are fetched again after a reconnect. (B2)
- [ ] A typed answer is sent instead of a hovered option, and survives picking another.
- [ ] Changing model or effort while a reply runs applies to the next prompt and says so; in-flight and queued prompts keep their snapshots. (F2)
- [ ] An unavailable or withdrawn model disables new sends with a reason and a way to choose another; the draft and queue survive. (F2)
- [ ] Context meter shows unknown instead of a guessed exact count when usage or limit is missing, and updates its limit on model change. (F4)
- [ ] Follow-up generation failure does not mark the reply failed or push the transcript. (F5)

### Accessibility and load

- [ ] Rows of a working turn stay in the accessibility tree; only meaningful status changes are announced. (C1)
- [ ] Transcript rows and the timeline stay out of the Tab order; their controls do not. (C1)
- [ ] Suggestion rows and follow-ups keep native button semantics, scroll or wrap in RTL, expose truncated prompt text by accessible name or tooltip, and do not animate under reduced motion. (F1)
- [ ] A large model catalog opens without jank, search filters without layout jump, unavailable models remain readable, and long model names truncate without moving the toolbar. (F2)
- [ ] Long output and large groups open without freezing the page. (code output)

## Not planned

Tool and skill marketplaces, voice calls, prompt variables, sharing and ratings from Open WebUI. From OpenCode and t3code: provider management, worktree setup, pull request and issue views, subagent trees, remote pairing and automations. From Elavie: category-tier prompt suggestion groups, live suggestion autocomplete in the composer, number-key suggestion pickers and a full-screen virtualized model command palette.

## Acceptance

Type in a new chat, tap a suggestion, choose another with a non-empty draft and confirm the replacement, switch model and effort, watch the context meter follow, send, queue two follow-ups, steer a third, stash a fourth, switch chats, return: each went once, to the right chat. Stop, retry, edit a prompt, copy the reply, choose a generated follow-up. Repeat with the keyboard only, on a phone, in RTL and with reduced motion.
