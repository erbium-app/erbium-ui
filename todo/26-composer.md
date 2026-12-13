# Editor API for pages and an agentic composer

The shared editor foundations are in place. Start with the [standalone border beam and foundation phases](#foundation-and-delivery-order). Complete the [editor integration checks](#editor-work-in-commit-order) alongside the first text fixture. The website prompt still sends strings. The inline reference exists only in tests.

## What the local references teach us

Paths are relative to `/Volumes/AlirezaDev/Codes`. These are observations at the listed revisions, followed by design choices for Erbium.

| Reference and review surface | Useful behavior | Decision |
| --- | --- | --- |
| Elavie `8c6101488`, `Fullstack/elavie/packages/ui/composer/README.md` feature list and `apps/storybook/stories/composer/*.stories.tsx` story names only | Mentions, content tags, smart links, tools, attachments, history, model comparison, voice, steering queue and questionnaires | Treat these as separate consumers of the draft. Keep model controls, voice and queue policy out of editor props. No Elavie implementation was used. |
| Fluid Functionalism `1f716642`, `Packages/fluid-functionalism/lib/docs/api/input-message.ts`, `registry/default/input-message.tsx` | Picker and drop share limits, preview row, compact controls, editable queue, history at line boundaries, suggestions that fill without sending | Give files a dedicated region. Keep history and queue separate from document Undo. A suggestion must never auto-send. |
| coss `106c20b6`, `Packages/coss/apps/ui/content/docs/components/composer.mdx`, `packages/ui/src/lib/composer-{query,clipboard}.ts` | Typed text, mention and action parts, query identity, disabled results, structured clipboard with readable fallback | Borrow the distinctions between result kinds. Derive parts at submission from the document. Avoid a second editable parts array and an independent contenteditable history. |
| UI `785028269`, `Packages/ui/apps/v4/content/docs/ai-elements/base/prompt-input.mdx`, `examples/base/prompt-input-demo.tsx` under `apps/v4` | InputGroup with attachment chips above text and attach, model and send controls below | Reuse the existing [Attachment parts](../packages/ui/src/components/attachment.tsx) and [InputGroup](../packages/ui/src/components/input-group.tsx). Keep controls outside ProseMirror. |
| t3code `2292cca56a`, `Chat/t3code/apps/web/src`, especially `composer-logic.ts`, `components/chat/useComposerTriggerState.ts`, `composerDraftStore.test.ts` and `components/ComposerPromptEditorTiptap.input.browser.test.tsx` | Paths, skills, pull requests, explicit dismissal, terminal selections, project and worktree choices, missing-file recovery, cross-tab drafts and attachment Undo | Use scoped identities and immutable request snapshots. Preserve a missing item visibly. Never infer identity from display text, a filename or the active project after a switch. |

## Base UI review

Local checkout `Packages/base-ui` at `03fb4c0c2`. The async Autocomplete demo under `docs/src/app/(docs)/react/components/autocomplete/demos/async` owns its controlled input, request cancellation and status. The filterable menu demo uses a separate search field. Use those compositions for standalone pickers. Inside Tiptap keep one editable element and one keyboard owner. Reuse `Autocomplete.useFilter().contains` from the installed package for locale-aware local matching. Treat provider results as prefiltered. Let Tiptap supply the abort signal and popup anchor.

## Ownership and public surface

| Owner | Owns | Boundary |
| --- | --- | --- |
| `packages/react/src/editor` | Tiptap instance lifetime, schema, document, mapped selection, history, input order, suggestion interaction and clipboard conversion | Knows no chat, filesystem, provider, upload client, storage key or agent SDK. |
| Future `@erbium-ui/react/composer` | One draft per scope, attachment state transitions, active controls, pending send, generation, cancellation and retention rules | Composes editor primitives. Exposes narrow selectors and transition callbacks. No second editor state tree. |
| Future `packages/ui/src/blocks/composer.tsx` | Ready-to-use styled block with composable context, attachments, input, actions, status and submit regions | Uses Erbium controls and tokens, RTL, focus and reduced motion. No transport decisions in the block. |
| Host application | Identity, permissions, project, branch, worktree, providers, prefetch, storage adapter, upload execution, speech and TanStack AI | Resolves IDs at send time. Owns the final allowed tools, request routing and acknowledgement. |

**Keep the working contracts.** [Editor.Root](../packages/react/src/editor/parts.tsx) already supports managed and externally owned instances. Keep `defaultValue` initial-only, `onDocumentChange(doc, details)` immutable and `useEditorInstance()` available for integration. Do not feed JSON back on each edit. Keep the existing [EditorCommand](../packages/react/src/editor/core.ts) synchronous and safe to probe. A capability check must never fetch, upload, run a plugin or send a message.

**State has three lifetimes.** Store authored content and inline reference identities in the editor document. Store removable quotes, attachment records and selections such as the active model alongside the draft. Keep active menu rows, search results, upload controllers, object URLs, partial dictation and streaming replies transient. Derive plain text, Markdown and submission parts on demand. A saved page and a submitted message have different schemas.

## Editor work in commit order

### E1. Share the prompt preset

The [prompt preset](../packages/react/src/editor/presets/composer.ts) accepts extra extensions, clipboard policy, task item and submission callback. The [styled editor](../packages/ui/src/editor/editor.tsx) supplies the design system checkbox. Keep each mounted editor’s history independent.

### E2. Give keys one owner

Suggestions handle Enter before the preset requests submission. The [website prompt](../apps/website/src/components/composer.tsx) uses form validation. Shift+Enter stays available for breaks.

- [ ] Verify real IME confirmation, mobile return keys, screen reader announcements, RTL positioning and reduced motion. Select a file with Enter while a page editor is mounted. Confirm focus stays in the prompt, no message sends and Undo leaves the page untouched.

### E3. Share suggestion interaction

The [plugin](../packages/react/src/editor/suggestion/plugin.ts) and [headless menu](../packages/react/src/editor/suggestion/parts.tsx) serve both the page slash palette and the [styled prompt menu](../packages/ui/src/editor/editor-suggestion-menu.tsx). Use one menu per instance. See [public examples](../packages/content/react/editor.md#editorsuggestionmenu).

- [ ] Extend coverage for A → B → A queries after dismissal, permission changes during loading, provider removal, punctuation and non-Latin paths with spaces.
- [ ] Prefetch permitted recent items on scope entry. Partition cache by user, space, project and provider permissions. Clear on access changes. Preserve highlighted ID across refresh and offer explicit retry. Use Pacer only if host lookup needs coalescing.

### E4. Separate document edits from agent actions

[Items](../packages/react/src/editor/suggestion/source.ts) supply a literal insertion, a synchronous editor command or an explicit host action. Only a successful action can consume the still-current trigger. Dismissing a popup cannot revoke an already dispatched side effect.

- [ ] Require host authorization and confirmation for consequential actions. Attach an idempotency key before dispatch and reconcile pending work after a scope switch.

### E5. Prove an optional inline reference and clipboard policy

The [reference fixture](../packages/react/src/editor/suggestion/reference.test.tsx) keeps identity in JSON and exposes readable labels on copy. The page schema rejects the custom atom. File paste and drop can be handed to the host independently of Markdown text.

- [ ] Test cross-application HTML, image plus text, adjacent tokens, deletion and restore with real clipboard data. Treat external labels as ordinary text. Validate version, kind, scope and permissions before restoring a structured reference.

### E6. Prove snapshot and restore boundaries

The [scratchpad](../apps/website/src/components/scratchpad.tsx) sends selection snapshots to an opted-in receiver. The website tracks document and quote changes while submission is pending. The fixture covers a single paragraph with formatted text around a reference.

- [ ] Extend projection to complete blocks, nested lists and adjacent marks. Compare preview with outgoing parts. Keep attachments and quotes separate. Never send live references through a string-only route.
- [ ] Track scope, draft generation, attachment changes and tool settings through delayed validation and receipt. Test navigation, rejected sends and Undo after successful submission. Use a fresh keyed history for a new draft.

## Foundation and delivery order

Reviewed 2026-12-13. Elavie’s Storybook exports in `apps/storybook/stories/composer` provide the feature inventory. Use `BorderBeam`, `SuccessSweep`, `SubmitStates`, `Voice`, `QuestionnaireTransition`, model comparison, filtered suggestions and queue lifecycle as review scenarios. Keep Elavie implementation details out of the design.

The building-components and Vercel composition guides inform the boundaries below. Each phase should produce an independently testable example. Names are provisional. The first implementation commit should cover the beam alone.

| Phase | Deliverable | Exit check |
| --- | --- | --- |
| 1 | Standalone border beam, then verify existing UI parts | Demonstrate a generic card and an input frame without importing editor or chat code. |
| 2 | Headless draft, delivery decisions and ordered queue | Exercise state transitions with a fake host, including navigation during send. |
| 3 | Minimal text composer, scoped hotkeys and draft persistence | Two prompts can coexist. Leaving and returning restores the correct draft without sending anything. |
| 4 | Context, attachments, model, permissions and skills | A host can supply only the controls it supports. Invalid items have an actionable explanation. |
| 5 | Questions, approvals, queue controls, history and follow-ups | Run the interrupted-turn scenario below using fake events before connecting a transport. |
| 6 | Full session layout, skeletons, audio states and adapter | Verify empty and active layouts, delayed data and failure recovery. Wire TanStack AI in the app only after the fixture passes. |
| 7 | Image and video generation controls | Add a media variant without changing the text composer contract. |

### Build or reuse first

- [ ] Create a standalone styled `BorderBeam` registry component. The parent supplies the frame and radius. The overlay follows the perimeter without consuming layout space, intercepting input, clipping menus or covering the focus ring. Expose visual controls for color, thickness, trail length and duration through tokens or CSS variables. Keep the public playback options small, with stopped, looping and one-shot examples. Keep chat states outside this component.
- [ ] Show loading as a traveling beam, thinking as a quieter repeating border and acceptance as an optional single sweep. Map visual recipes in the block. Stop on completion, failure, cancellation and unmount. Avoid restarting on every token. Use CSS motion, a static reduced-motion treatment and a visible status label independent of color or animation. Check light, dark, forced colors, narrow frames and changing height.
- [ ] Verify [Questionnaire](../packages/ui/src/components/questionnaire.tsx), [Attachment](../packages/ui/src/components/attachment.tsx), InputGroup, Combobox, Menu, Button, Toggle, Kbd, Tooltip, Progress and Skeleton in isolation. Extend the existing primitive first if an interaction is missing. Build keyboard reorder behavior before queue rows. Promote it to a general primitive only if another ordered list shares its semantics.
- [ ] Separate pure draft transitions, queue ordering and submit eligibility from the React parts. Test each before styling. Keep audio capture, storage, search, permission enforcement and transport in adapters. A simulated provider must be sufficient to run every visual state.

### Composition contract

Lift the provider to the closest common owner of transcript suggestions, the queue and the input. Expose narrow reads of state, named actions and stable metadata such as scope and capabilities. Keep editor transactions local. A streaming token or microphone level should not invalidate the entire control bar. Support one owner for each value and explicit initial values for uncontrolled usage.

Proposed anatomy for the styled block, with host-specific controls supplied as children. The sketch shows proposed parts for a future release.

```tsx
<Composer.Root>
  <Composer.Queue />
  <Composer.Frame>
    <Composer.Context />
    <Composer.Attachments />
    <Composer.Input />
    <Composer.Actions>
      <AttachmentPicker />
      <SkillPicker />
      <ModelPicker />
      <PermissionMenu />
      <Composer.Submit />
    </Composer.Actions>
    <Composer.Status />
  </Composer.Frame>
</Composer.Root>
```

- [ ] Keep the provider independent of this layout. Give the draft explicit reset, restore and submit transitions. Offer explicit text, question, approval and later media compositions. Replace the active body within the same frame. Keep the draft and editor history alive while hidden, remove inactive controls from focus and accessibility navigation, and avoid nested forms. An app can omit any optional control without setting feature flags or supplying empty callbacks.
- [ ] Demonstrate a text-only variant, a coding agent with queue and permissions, and a question body using the same controller. Route toolbar actions, shortcuts and transcript suggestions through the same named operations. Expose stable slots and data attributes for appearance. Keep layout classes and skeleton hints in UI. Place quotes and attachments above the input, picker actions at the leading edge and voice and send at the trailing edge. Support compact layouts and scroll within a bounded input height. Keep the queue and task list in sibling docks.

## Chat state and delivery

The host publishes a scoped run snapshot with a request ID, phase, available actions and pending interactions. Derive a single primary action, explanation, placeholder and accessible status from this snapshot plus draft validity. Keep run phase, pending send, queue, active question and audio capture independent. A chat may be thinking while the user records a follow-up.

| Situation | Primary action | Required behavior |
| --- | --- | --- |
| Restoring, disconnected or delivery uncertain | Wait or reconcile | Explain why send is unavailable. Preserve local edits and avoid duplicate dispatch. |
| Idle with a valid draft | Send | Snapshot content, context, controls and scope before validation. Prevent repeated submission of that generation. |
| Submitting | Wait for receipt | Keep subsequent edits. Clear only the accepted generation or restore it on rejection without overwriting newer text. |
| Thinking, calling a tool or streaming | Queue if allowed, otherwise wait | Keep typing enabled. Offer Stop separately when supported. Show steer only for a host that supports it. |
| Question or approval pending | Answer or decide | Suspend normal submission and queue draining. Target the interaction ID. |
| Stopping | Wait | Do not assume cancellation succeeded. Reconcile outstanding items before resuming. |
| Failed or interrupted | Review or retry | Preserve unsent work. Distinguish delivery failure from a failed response to an accepted prompt. |

- [ ] Validate nonempty content, supported attachment-only sends, pending uploads, final transcription, references, model compatibility and permissions before any dispatch. Recheck at queue drain. Reject stale events by scope and request ID. Never auto-send text typed while waiting.
- [ ] Allow host-supplied localized placeholders for empty chat, follow-up, queued follow-up, waiting, missing context, listening and transcription. Provide a persistent accessible label and announce meaningful transitions once. Never replace typed content or announce each stream token.
- [ ] After a response, choosing a suggested answer fills the draft as one undoable edit and returns focus. If a draft exists offer insert, replace or cancel. Preserve context unless explicitly removed. A suggestion never submits or answers a pending questionnaire implicitly.

### Queue and history

- [ ] Keep each queued snapshot immutable with a stable item ID, revision, scope and delivery state. Support enqueue, edit, save, cancel edit, remove, move earlier or later and explicit send now where allowed. Preserve the working draft separately during edit. Pause dispatch of the item being edited. On conflict, show the newer state and let the user recover their edits as a draft.
- [ ] Drain one eligible item at a time in visible order after the host confirms readiness. Lock an in-flight item. Retain failed items with retry and removal. Do not silently skip a blocked item, resend on remount or treat Stop as permission to drain. Keep interrupt, steer at a safe boundary and ordinary queueing distinct.
- [ ] Provide keyboard and pointer reorder, visible buttons, position announcements and focus retention by ID. Test first, last, only and removed rows. Restore the pre-edit draft and caret on save or cancel. Keep sent history read-only until recalled into a new draft.

### Questions and permissions

- [ ] Present a question inside the composer frame, switching to the requested single choice, multiple choice, free text or mixed flow. Use QuestionnaireForm, its field errors and one step indicator. Respect required, optional, custom answer, back, skip and final review rules. Single-choice selection may advance, with final submission explicit.
- [ ] If a question arrives mid-composition, announce it and defer the switch until input composition finishes and typing pauses. Preserve draft, selection, files and unfinished answers by interaction ID. Order concurrent requests deterministically. Handle expiry, cancellation, rejection and resolution in another tab without applying an answer to a later question.
- [ ] Show requested tool, target, impact and allowed decisions in a separate approval body. Changing the default permission mode never approves a pending request. Resume the previous draft and focus after resolution. Keep collapsed requests discoverable and block unintended prompt submission.

## Keyboard contract

Reviewed `Packages/hotkeys` at `a3fc3ae3`, its React provider and scope guide, the installed React Hotkeys and core skills, [modal scopes](../packages/ui/src/lib/modal-hotkeys-scope.ts) and [player shortcuts](../packages/react/src/video-player/hotkeys.tsx). Use TanStack Hotkeys for named app and composer actions. Reuse the app catalog for remapping, localized Kbd hints, accessible labels and shortcut help. Target the active instance. Suspend inactive registrations before they consume events.

| Key or gesture | Web behavior |
| --- | --- |
| Enter / Shift+Enter | Tiptap accepts an active suggestion first. Otherwise request the current permitted primary action or insert a break. Questionnaire controls retain native keys. |
| `@` + path / `/` | Editor suggestions for files, directories, context, skills and commands. Preserve literal text, code and paths. |
| Up / Down | With a collapsed caret at the start or end and no popup, browse queued edits first from an empty prompt. Up starts at the newest. Down past the newest restores the scratch draft. With no queue, recall sent history. Keep ordinary multiline movement and selection intact. |
| Queue focus + Up / Down, Enter, Alt+Up / Down | Move focus, edit the selected item, or reorder it. Offer the same actions through buttons. Never discard an unsaved queue edit when moving. |
| Escape | Close the innermost popup or cancel the current edit first. A fresh Escape may interrupt an active run if enabled. No cascading Stop from a dismissed menu. |
| Escape twice | Optional checkpoint picker only in an idle session with checkpoints. Reset after a short interval, focus change or consumed key. Confirm rollback separately. |
| Shift+Tab | Preserve reverse focus traversal and list outdent. Offer permission cycling in an explicit command mode or via a rebindable action. Cycle only allowed modes such as auto, manual, accept edits and plan. Require explicit privileged selection for bypass. |
| Ctrl+C, Ctrl+R, Ctrl+O | Preserve copy, reload and open-file defaults on web. Offer cancel draft, reverse history search and expanded transcript as discoverable actions with configurable alternatives. Terminal bindings require an explicit host profile. Never exit the page on an empty draft. |
| `?` | Show shortcut help outside text entry when enabled. Allow literal punctuation inside the editor. Always provide a help button. |

- [ ] Verify dialog and modal priority, menus, IME, key repeat, selected text, lists, code, two simultaneous prompts, non-US layouts and remapped bindings. Never intercept a handled event or run global capture handlers ahead of Tiptap. Test that disabled actions leave native defaults available.

## Persistence and navigation

- [ ] Enable draft recovery in the app for permitted scopes. Keep browser storage opt-in in the library. Save through Pacer during edits and flush the latest immutable snapshot **before** route or scope changes, including back/forward and a transition from a new chat to its assigned ID. Use visibility and page-hide as best-effort fallbacks. Do not depend on unmount or a network request during unload.
- [ ] Persist versioned editor JSON, safe context, durable attachment IDs, permitted settings and partial answers separately by identity. Restore after hydration only if the user has not already edited. Cancel stale writes, protect newer revisions across tabs and retain a deletion marker after accepted sends so old timers cannot resurrect drafts. Reconcile queued requests with the host separately.
- [ ] Test typing then navigating before debounce, A → B → A, refresh, sign-out, private sessions, denied storage, stale schema, missing files and a late receipt for the previous page. Indicate unsaved work and provide recovery on failure. Never persist raw audio, temporary transcripts or privileged approvals.

## Controls, content and presentation

- [ ] Model picker shows provider, availability, capabilities and supported effort. Permission controls show the active policy. Skills and plugins are searchable, removable and scoped to the current project. Revalidate choices after a model or workspace switch. Explain incompatibilities before changing user selections.
- [ ] Provide context usage and remaining budget when known, inspectable sources, add file or directory, remove, and explicit compaction with progress, result and retry. Separate attaching a new upload from referencing an existing file. Preserve draft, pinned context and original source links through compaction. Mark stale estimates as unknown.
- [ ] Support Markdown paste and copy, fenced code with language-aware highlighting, raw code copy and full selection copy as Markdown. Reuse [CodePanel controls](../packages/ui/src/editor/editor-code-block.tsx) and [CodeBlock presentation](../packages/ui/src/blocks/code-block.tsx). Keep editable code native and highlights decorative. Preserve whitespace, caret, Undo and literal paste inside code. Test unknown languages and large snippets without requiring a highlighter to type.
- [ ] Model audio as requesting access, listening, paused where supported, awaiting transcription, reviewing, cancelled or failed. Show elapsed time and live text only when available. Allow stop, cancel and retry. Never send partial speech. Preserve manual edits if the insertion target moves or disappears.
- [ ] Center the empty-chat frame and move the same mounted input to the bottom on the first accepted turn. Reserve transcript space, handle mobile keyboard and safe areas, keep scroll anchoring, focus, selection and Undo. Keep rejected first sends centered. Skip movement for reduced motion.
- [ ] Use Skeleton with the real frame, spacing, control heights, icon sizes, line counts and realistic sample data. Match empty, docked, attachment, queue and question geometry at compact and wide widths. Render known controls at final size. A thinking run must leave the usable input visible. Compare bounds before and after hydration and ensure placeholders cannot receive focus.

## Future image and video variant

- [ ] Supply settings from model capabilities through a separate media settings composition. Include aspect ratio, image dimensions and count, video duration, audio inclusion, generation quality, lighting and perspective presets. Show duration only for time-based output. Include reference images where supported.
- [ ] Keep model-specific defaults and constraints in the host. Validate combinations and show affected settings when switching models. Snapshot resolved values with each queued request and restore them on edit. Test a text-only model, a still-image model and video with optional audio. Keep generation audio separate from microphone input.

## Acceptance scenario

- [ ] Start centered, paste fenced code, reference a file and accept a suggested follow-up. Navigate away immediately and restore. Send once, then queue two follow-ups during thinking. Reorder and edit with keys. Receive a question while typing, answer it and verify draft and caret recovery. Stop the run, reconcile the queue, switch chats and deliver a delayed receipt. Confirm no duplicate send, lost edits, background shortcut or cross-chat data. Repeat with reduced motion and keyboard only.

## Later composer backlog

Use these implementation details alongside the phases above.

### Attachments and context

- [ ] Unify picker, pasted images and local drop. Apply size, type, count, duplicate and partial-batch rules once. Provide preview, progress, retry, cancel, remove and reattach. A referenced existing file and an upload are distinct. Decide whether a file-only send is valid for each host.
- [ ] Model pending, uploading, ready, failed and needs-reattach records with stable local IDs. Keep File objects and preview URLs in a draft-scoped resource owner. Release them after removal, Undo retention expiry or teardown. Ignore late completions after removal or scope change. Block unresolved sends and expose the reason.
- [ ] Keep quotes editable and removable. Support file paths, selected code and line ranges, terminal snapshots, document links, plugin references and future project context. Show source and scope. Recheck access, size and availability before sending.

### Drafts, prefetch and coding agents

- [ ] Add opt-in localStorage after hydration. Key by user, workspace or space, project and chat or new-draft ID. Save versioned JSON, safe context and durable attachment IDs with Pacer. Flush on switch, protect newer generations across tabs and recover from quota, corruption and unknown versions. Do not store raw files, local paths without consent, tokens or secrets. Allow private spaces to disable persistence.
- [ ] Keep prompt history, named stashes, pending requests and queued follow-ups separate from Undo. Preserve the unsent draft when browsing history. Limit recall to caret boundaries with no popup. Test queue edit, reorder, cancellation, rejection and Stop.
- [ ] Add project, repository, branch, worktree, agent, model, effort and permission controls only when supplied by the host. Pin scope at dispatch. On retarget, revalidate references, invalidate stale results and require a decision about incompatible draft items. Never silently run against another checkout.
- [ ] Use an app adapter for TanStack AI. Translate versioned parts on both new and existing chat paths and in replay. Correlate send, acceptance, streaming, Stop and failure by request ID. Retain the draft on ambiguous delivery and support idempotent retry. Keep streaming available alongside the next draft. Separate send, queue and steer policies.
- [ ] Reserve a voice control and a mapped insertion target. Keep partial transcripts transient. Commit final text as one undoable edit only if the original scope and range remain valid. Handle cancellation, permission denial and manual typing. Defer recording and transcription.
- [ ] Evaluate intent-based recommendations only after local recent items work. Treat Jev as an unverified candidate until the exact product, data boundary, latency and cost are known. Allow opt-out, avoid shipping private draft text by default and require explicit acceptance. Recommendations never execute a plugin or submit.

See [editor work](./25-editor.md), [chat and docks](./20-chat-experience.md) and [files and session UI](./11-files-and-session-ui.md). Turbopuffer and dedicated performance work remain deferred.
