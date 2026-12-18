# Composer primitives and delivery plan

**Implementation checkpoint, 2026-12-15.** The [headless composer](../packages/react/src/composer/index.ts) and [styled block](../packages/ui/src/blocks/composer.tsx) now exist. See the [prompt example](../packages/showcase/src/composer/variants/overview.tsx) and [image draft](../packages/showcase/src/dropzone/variants/composer.tsx). The [website](../apps/website/src/components/composer.tsx) uses the headless draft, delivery, attachments, suggestions and reset through the styled block. The app supplies form validation, Stop and text-only transport.

**Next for the website** is in [28](./28-agent-experience.md): drafts, keys, touch and queue. **Next for the library:** prove the compact reply and edit flows with the same controller. Next add opt-in persistence, then queue and request handling. The phase table below describes the target, including unfinished work.

- [x] Capture JSON only on submit, with scope, revision, typed host data and intent. Lock duplicate submissions. Reconcile receipts by operation ID. Reset Undo only on unchanged acceptance. Abort on scope teardown.
- [x] Support Enter or modified Enter, cancellable ghost text, Tab acceptance, Escape dismissal, local and async grouped providers, and a typed plugin composition helper.
- [x] Compose page drops, attachment cards, inline references, status and submit controls. Keep the upload transport in the host.
- [ ] Add host draft capture and restore actions, versioned storage with a navigation flush, missing-file recovery and new-chat handoff. Changing scope currently remounts the editor.
- [ ] Add submenu navigation, source prefetch, large text paste policy, remappable shortcuts and live preference updates. Preset extensions currently initialize on mount.
- [ ] Prove the remaining agent controls, queue, recall, suspended question flow, permission checks, destination validation and TanStack AI projection with a fake host before wiring real services.

## Composer surfaces

Build one rich input with Tiptap included. The styled block wraps the headless composer. Register plugins and attachment handling on the root. An external editor owner remains a future integration. Each active draft has one editor, one Undo history and an optional attachment manager. The surrounding surface supplies the destination, allowed actions and layout.

| Surface | Reuse the composer for | Host responsibilities |
| --- | --- | --- |
| Chat and agent sessions | Start a conversation, send from the dock, edit a message or answer a request | Keep the draft through docking. Add model selection, tools, queue and Stop only where supported. |
| Task boards and issue details | Start a discussion from a card, reply in the activity feed or edit a comment | Identify the task and thread, resolve people mentions and enforce edit permissions. Moving a card between columns preserves its draft. |
| Documents and blocks | Comment on selected text or a block, reply in a floating thread or sidebar and edit a comment inline | Map the anchor through document edits, maintain highlights and handle deleted targets. The page and comment have independent selections and Undo histories. |
| Thread inbox | Continue a reply started on the original surface | Resolve the same thread, permissions and draft identity. Opening the inbox must not submit or duplicate a reply. |
| [Code and diff reviews](./11-files-and-session-ui.md#2-review-comments) | Write a line or range comment and reply in the review thread | Track file, revision, side and range. Handle outdated anchors and publish pending reviews. |
| Contextual AI | Compose a rich rewrite request with references or attachments | Supply selected context and own streaming, preview, accept and discard. Keep the existing filterable Ask AI menu for short commands. |

**First proof.** Deliver a docked chat prompt and a compact task comment with the same input and submission path. Exercise replies and inline edits before adding agent controls. Then reuse the compact composition for document threads and reviews. Inbox replies and future image or canvas pins can follow when those hosts exist. A pin supplies an asset ID and location through the host, with no geometry in the composer.

**Draft identity.** Scope drafts by workspace, author and resource. Distinguish a new discussion by a temporary draft ID, a reply by thread ID and an edit by comment ID and expected revision. Keep placement out of the key. Move the active composer or transfer ownership explicitly between views. Test switching from a floating reply to the sidebar while an upload is pending, then opening another thread before the first receipt arrives.

**Comment contract.** The host supplies create, reply or edit intent and persists the rich document with stable mention IDs. Derive plain text for previews. Initialize edits from the saved document and preserve local changes on conflicts or lost permissions. Thread display, reactions, resolution, unread state and notifications belong to the discussion surface. Mount an editor only while authoring. Keep long-form documents in Editor and simple titles in ordinary inputs.

## Current implementation

Source checkpoint for the 0.8.0 composer migration. The table lists existing code to reuse. Availability in the workspace does not imply an npm release.

| Existing piece | What works | Integration boundary |
| --- | --- | --- |
| [Composer preset](../packages/react/src/editor/presets/composer.ts) and [suggestion menu](../packages/ui/src/editor/editor-suggestion-menu.tsx) | Markdown clipboard, configurable extensions, suggestion selection before Enter, Shift+Enter and IME guards | Keep one editable surface. Supply scoped providers for files, context, skills and slash actions. |
| [Editor references](../packages/react/src/editor/reference/index.ts), [Chip](../packages/ui/src/components/chip.tsx) and [Reference Preview](../packages/ui/src/blocks/reference-preview.tsx) | Atomic mentions, ordered attachment identities, batch attach, detach with all mentions in one Undo step, hover and pinned preview, ordered projection and deduplicated manifest | A chip draws a label. Resolve access and content from scope and ID. Copy exports readable labels. |
| [Dropzone](../packages/content/react/dropzone.md) and [styled block](../packages/ui/src/blocks/dropzone.tsx) | Local and page routing, picker, paste outside editable controls, validation with partial acceptance, dashed area and overlay | A local zone wins. The latest eligible page zone is the fallback. Hidden and inert destinations are excluded. Explicitly scope simultaneous composers. |
| [Upload](../packages/content/react/upload.md) and [Attachment Manager](../packages/content/react/attachment-manager.md) | Concurrent attempts, progress, retry, cancellation, preview URLs, duplicate policy, scoped resources, readiness and Undo retention | The host supplies the handler. Subscribe per card with `useUpload` and per list with `useAttachments`. |
| [Editor dropzone](../packages/react/src/editor/attachments.ts) and `UploadAttachment` | Editor clipboard, picker and page drops use the same rules. Cards show preview, status, Retry and Remove. | Pass `clipboard` to the preset and `onDocumentChange` to Editor. Pass the same rules to Dropzone and call `attach(editor, files, details)`. |
| [BorderBeam](../packages/ui/src/blocks/border-beam.tsx) | Decorative `sweep` and `orbit` effects with `once`, `loop` and `stopped` playback | Map run states and accessible status text in the composer frame. |
| [Questionnaire](../packages/ui/src/components/questionnaire.tsx), InputGroup, Combobox, Menu, Toggle, Kbd, Tooltip, Progress and Skeleton | Existing interaction and presentation parts | Compose these before extracting additional generic controls. |

### What the examples prove

- **Website.** Both chat routes share one mounted composer. A new chat is untitled until a title generation, running beside its first reply, streams into the sidebar and header. They send a nonblank prompt string, which can consist of attached text alone. The composer offers `/` commands and a Tab completion. The draft reads `.txt`, `.md` and `.markdown` locally up to 64,000 bytes each. Preview and submit append quoted text from files. Unfinished or failed reads block send. A confirmed unchanged draft remounts with fresh history. [Tests](../apps/website/src/components/composer.test.tsx) cover partial rejection, preview, blocked submit, removal and retry. The local scope `prompt` is a fixture choice. Replace it with a real draft identity before sharing or persisting resources.
- **Showcase.** The [form](../packages/showcase/src/dropzone/variants/overview.tsx), [dialog](../packages/showcase/src/dropzone/variants/dialog.tsx) and [image composer](../packages/showcase/src/dropzone/variants/composer.tsx) use [simulated uploads](../packages/showcase/src/uploading.ts). The composer allows images up to 20 MB, offers attached images through `@`, and restores removed references on Undo. It has no real send path. Keep these limits and simulated keys out of the shared API.
- **Still unverified.** Review the light and dark overlay with real external drags, cancellation, nested dialogs, touch picker and mixed clipboard data. The source checkpoint passed React and website tests, registry verification and a separate build. Repository-wide lint remains blocked by unrelated diagnostics.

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
| `@erbium-ui/react/composer` | Scoped draft identity, revisions, submission decisions and receipts. Optional parts handle resources, recall and queue ordering | Composes editor primitives. Exposes narrow selectors and transition callbacks. No second editor state tree. |
| `packages/ui/src/blocks/composer.tsx` | Ready-to-use styled block with composable context, attachments, input, actions, status and submit regions | Uses Erbium controls and tokens, RTL, focus and reduced motion. No transport decisions in the block. |
| Host application | Identity, permissions, project, branch, worktree, providers, prefetch, storage adapter, upload execution, speech and TanStack AI | Resolves IDs at send time. Owns the final allowed tools, request routing and acknowledgement. |

**Keep the working contracts.** [Editor.Root](../packages/react/src/editor/parts.tsx) already supports managed and externally owned instances. Keep `defaultValue` initial-only, `onDocumentChange(doc, details)` immutable and `useEditorInstance()` available for integration. Do not feed JSON back on each edit. Keep the existing [EditorCommand](../packages/react/src/editor/core.ts) synchronous and safe to probe. A capability check must never fetch, upload, run a plugin or send a message.

**State has three lifetimes.** Store authored content, ordered attachment identities and inline reference identities in the editor document. Store removable quotes, attachment records and selections such as the active model alongside the draft. Keep active menu rows, search results, upload controllers, object URLs, partial dictation and streaming replies transient. Derive plain text, Markdown and submission parts on demand. A saved page and a submitted message have different schemas.

## Editor work in commit order

### E1. Share the prompt preset

The [prompt preset](../packages/react/src/editor/presets/composer.ts) accepts extra extensions, clipboard policy, task item and submission callback. The [styled editor](../packages/ui/src/editor/editor.tsx) supplies the design system checkbox. Keep each mounted editor’s history independent.

### E2. Give keys one owner

Suggestions handle Enter before the preset requests submission. The [website prompt](../apps/website/src/components/composer.tsx) uses form validation. Shift+Enter stays available for breaks.

- [ ] Make the return key insert a line on touch devices ([28 D1](./28-agent-experience.md#4-keyboard-and-touch)). The preset picks Enter or Mod+Enter only.
- [ ] Verify real IME confirmation, screen reader announcements, RTL positioning and reduced motion. Select a file with Enter while a page editor is mounted. Confirm focus stays in the prompt, no message sends and Undo leaves the page untouched.

### E3. Share suggestion interaction

The [plugin](../packages/react/src/editor/suggestion/plugin.ts) and [headless menu](../packages/react/src/editor/suggestion/parts.tsx) serve both the page slash palette and the [styled prompt menu](../packages/ui/src/editor/editor-suggestion-menu.tsx). Use one menu per instance. See [public examples](../packages/content/react/editor.md#editorsuggestionmenu).

- [ ] Extend coverage for A → B → A queries after dismissal, permission changes during loading, provider removal, punctuation and non-Latin paths with spaces.
- [ ] Prefetch permitted recent items on scope entry. Partition cache by user, space, project and provider permissions. Clear on access changes. Preserve highlighted ID across refresh and offer explicit retry. Use Pacer only if host lookup needs coalescing.

### E4. Separate document edits from agent actions

[Items](../packages/react/src/editor/suggestion/source.ts) supply a literal insertion, a synchronous editor command or an explicit host action. Only a successful action can consume the still-current trigger. Dismissing a popup cannot revoke an already dispatched side effect.

- [ ] Require host authorization and confirmation for consequential actions. Attach an idempotency key before dispatch and reconcile pending work after a scope switch.

### E5. Prove an optional inline reference and clipboard policy

Done 2026-12-13. `@erbium-ui/react/editor/reference` stores `{ scope, id, kind, label }` in an atomic node. Nothing parses one from HTML or Markdown, and copy writes labels only. The [tests](../packages/react/src/editor/reference/reference.test.tsx) cover `@` insertion by keyboard and pointer, adjacent and repeated atoms, single-occurrence deletion, marks, pasting its own copied HTML, forged markup and restore. Attachments are a history-tracked document attribute. `detachEditorReference` removes an attachment and all its mentions in one Undo step. The styled [Reference Preview](../packages/ui/src/blocks/reference-preview.tsx) shares one hover card and one popover per surface.

- [ ] Test real clipboard data, cross-application HTML, image plus text and native caret Backspace in a browser. jsdom covers ProseMirror's handlers only.
- [ ] Restore a structured reference on same-editor paste after rechecking `accept`. Paste now produces readable text.
- [x] Retain detached files in the manager for Undo. Detach cancels an active attempt and restoring the reference retries a canceled upload.
- [ ] Define retention across navigation and queue handoff. Recheck access on Undo. Call `release()` only when detached files cannot return and `clear()` when the entire owner can be disposed.

### E6. Prove snapshot and restore boundaries

The website tracks document changes while submission is pending. The fixture covers a single paragraph with formatted text around a reference.

- [x] Project references in order with Markdown text parts and a deduplicated manifest. A fake host resolves each key to media and refuses unresolved or string-only sends.
- [ ] Compare the preview with outgoing parts in an app. Keep attachments and quotes separate. Wire a real transport only through the TanStack AI adapter.
- [ ] Track scope, draft generation, attachment changes and tool settings through delayed validation and receipt. Test navigation, rejected sends and Undo after successful submission. Use a fresh keyed history for a new draft.

## Foundation and delivery order

Reviewed 2026-12-13. Elavie’s Storybook exports in `apps/storybook/stories/composer` provide the feature inventory. Use `BorderBeam`, `SuccessSweep`, `SubmitStates`, `Voice`, `QuestionnaireTransition`, model comparison, filtered suggestions and queue lifecycle as review scenarios. Keep Elavie implementation details out of the design.

### Primitives to build in order

These are proposed responsibilities. Only promote an independent package entry when another consumer needs the same behavior. Each row should produce a small, testable change. P1–P4 are sufficient for the first reusable composer.

| Step | Build and owner | Acceptance check |
| --- | --- | --- |
| P1 | **Draft and delivery decisions** in `packages/react/src/composer/core.ts`. Implement the [snapshot and receipt contract](#proposed-integration-contract) and derive eligible actions from host facts, preferences and operation-specific blockers. | Pure tests for empty content, busy versus read-only, file failures, duplicate Enter, rejection, uncertain receipt, edits during send and A → B → A. Only the exact accepted revision clears. |
| P2 | **Scoped provider and selectors** in React. Expose capture, submit, restore and reset. Connect one editor and an optional existing attachment manager per draft. | A chat prompt and a comment have independent histories and resources. Moving a reply between views retains its draft. A delayed result reaches its original draft. Progress and streaming leave the input and action bar stable. |
| P3 | **Composer frame and actions** in `packages/ui/src/blocks/composer.tsx`. Compose input, context, attachment strip, toolbar, submit, Stop, status, beam and skeleton. Route TanStack Hotkeys and buttons through the same decisions. | Prove docked chat and compact comment variants with a fake host. Test create, reply and edit without agent controls. Test menu precedence, IME, configurable Enter, disabled reasons, focus return and reduced motion. |
| P4 | **Draft persistence adapter** in the host. Add versioned restore, Pacer saves and a flush on navigation. Keep browser storage opt-in. | Restore the correct unsent draft after route changes. A stale write cannot replace a newer draft. Missing local files offer reattachment. |
| P5 | **Context and command sources** using the editor menu. Add scoped search, prefetch, cancellation, submenus and approval boundaries. Compose model, permission, skill, context budget and execution destination pickers in UI. | Mention a file twice, add a host source, preview the ordered outgoing parts, then change project or sandbox. Reject stale or unauthorized items before dispatch. |
| P6 | **Queue and recall** as optional state with a styled queue dock. Reuse [sorting work](./22-drag-and-drop.md) for movement. | Arrow-key edit and reorder preserve the unsent draft. Distinguish queue, steer, interrupt and history. Handle rejection and concurrent changes by item ID and revision. |
| P7 | **Question and approval flow** keyed by request ID. Compose Questionnaire and permission actions in the same frame. | A request arriving mid-typing cannot consume the next keystroke. Preserve the suspended draft and its Undo history. Test expiry, reconnect and independent answer submission. |
| P8 | **Session integration** in the app. Add the structured TanStack AI adapter, replay, transcript follow-ups and empty-to-docked layout. | Run the [acceptance scenario](#acceptance-scenario) on new and existing chats. Compare preview, submitted parts and replay. Verify exact-size loading states. |
| Later | **Voice and media variants** through host adapters and typed draft settings. Keep storage transport independent. | Final dictation inserts once at a valid range. Changing model revalidates image and video settings. Plain text works without either variant. |

### Build or reuse first

- [x] Reuse the standalone BorderBeam, Chip, Attachment, Reference Preview, Dropzone, Upload and Attachment Manager listed in the [inventory](#current-implementation).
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

## Headless state model

Design proposal for phase 2, reviewed 2026-12-13. Build the first slice with a text draft and a fake host. The state inventory below specifies behavior across the system. Only the rows marked core belong in the required headless controller.

### Evidence and decisions

Sources are relative to the checkouts above. T3 paths below use `apps/web/src` unless qualified. The execution picker and generative media model are Erbium requirements extrapolated from the observed boundaries.

| Observed explicit state | Implicit state and consequence |
| --- | --- |
| T3 `components/chat/composerSubmission.ts` distinguishes a provider turn from a pending answer. `ComposerPrimaryActions.tsx` includes last step, responding, held send, worktree preparation and pending stop. | A missing model can block a new turn while an answer is still valid. Validate each operation against its own destination. Progress to the next step is local. Stop can be pending while the run is still active. |
| T3 `docs/user/composer.md`, `lib/composerDraftUploads.ts` and `apps/mobile/src/lib/composerAttachmentUploadQueue.ts` distinguish environment-local paths, uploads, interrupted files and durable mobile intake. | A preview does not guarantee delivery. A ready file on machine A may be unusable on B. Offline queueing requires durable bytes and an explicit host guarantee. |
| T3 `components/chat/useComposerTriggerState.ts` remembers dismissed triggers. `components/chat/OpenInPicker.tsx` nests an editor submenu in a controlled menu. | Closed can mean dismissed at an unchanged range. A child popup may own focus while its parent remains open. Focus leaving the input alone cannot mean the session ended. |
| T3 `apps/mobile/src/lib/composerEnterBehavior.ts` has send and newline preferences. Its user guide describes queue versus steer, an alternate shortcut, environment-specific prediction, stash and history recall. | The same key has different meanings by focus, capability, caret and preference. A recalled prompt can become a new draft. A prediction is never authored content until accepted. |
| Fluid `registry/default/input-message.tsx` groups submitted and streaming as busy, checks queue support and content, and tracks the prior busy or error state. | Empty while busy may show Stop. A valid follow-up can show Queue. An error must hold the queue. Require an explicit host readiness signal before release because an idle render can also mean reconnect or initial mount. |
| Fluid’s same component retains scratch text, history index, suggestion highlight, drag and focus state. `app/docs/input-message/queued-chat-demo.tsx` carries attachments and a stable queued ID into the transcript. | Recall, hover, animation and queue ownership have different lifetimes. Transfer resource ownership on acceptance. Never use an animation callback as an acknowledgement. |

### Ownership and lifetime

| Owner | Explicit facts and transitions | Derive or discard |
| --- | --- | --- |
| Core draft | Opaque scope key, draft ID, generation, content revision, immutable editor snapshot and optional typed draft data. Reset or restore starts a fresh generation. User edits increment revision. | Derive content presence from meaningful nodes plus allowed payloads. Selection, hover, progress and streaming never dirty the draft. |
| Core operation | A captured intent has an operation ID and snapshot key. Checking → awaiting receipt → accepted, rejected or uncertain. Cancel before dispatch, reconcile after dispatch. | Derive pending and duplicate protection per intent and snapshot. Clear only the exact accepted revision. A late outcome must still reach its original owner. |
| Core decision | Read the current intent, draft summary, granted operations, applicable blockers and preference. | Compute the primary action, alternatives, disabled reason and recovery action together. Never store separate copies of button mode, canSend and isBusy. |
| Editor | Document, selection, Undo, focus, IME, active trigger range and pending suggestion acceptance. | Read a summary for controls. Serialize only for capture, persistence or export. Share the immutable document until projection is required. |
| Host session | Scope loading, ready, unavailable, reconnecting or read-only. Independent run ID, phase, stop receipt, readiness for another turn and capabilities. | A host can allow local editing while disconnected. Neither a disconnected run nor an unobserved one counts as idle. |
| Optional draft storage | Unhydrated, restoring, clean, dirty, saving, conflict or failed. Track last saved revision per key. | Saving revision N while editing N+1 leaves the newer draft dirty. Storage errors never imply a failed send. |
| Optional queue and recall | Queue snapshots by ID and revision. Separate browse cursor, scratch draft, edit target and pending reorder. | Derive position and move availability. Discard cursors on exit. Persist accepted queue order only in its authoritative owner. |
| Optional response flow | Request ID, kind, step, answer drafts, validation, expiry and response receipt. | Derive completion and next action from the current step. Retain the suspended ordinary draft independently. |
| Optional resource adapters | File intake, reference resolution, context compaction, audio and media jobs each have independent IDs and attempts. | Emit only relevant submission constraints and stable references. Keep progress, controllers, bytes and previews outside draft history. |
| Local interaction parts | Popup nesting, highlighted item, search text, pointer versus keyboard input, drag depth, scroll, expansion and focus return. | Dispose on dismissal or scope change. Never persist these or couple them to the session phase. |
| App domain | Computer, VPS, sandbox, account, model, tools, billing, project, branch, environment permissions and generation settings. | Supply typed draft data, capabilities and validation. Keep credentials, SDK objects and policy enforcement in the host. |

### Proposed integration contract

Use a typed draft payload for downstream choices. A plain text consumer needs no payload, queue, network client or machine catalog. This sketch describes the boundary to test before committing public names.

```ts
type Stamp = {
  scopeKey: string;
  draftId: string;
  generation: number;
  revision: number;
};

type Snapshot<Data> = Readonly<{
  stamp: Readonly<Stamp>;
  doc: EditorDocument;
  data: Data;
}>;

// Example host intents. The shared controller accepts the host's intent type.
type CommentIntent =
  | { kind: "createThread"; targetId: string }
  | { kind: "reply"; threadId: string }
  | { kind: "editComment"; commentId: string; expectedRevision: number };

type ChatIntent =
  | { kind: "send" | "queue" | "steer" }
  | { kind: "saveEdit"; itemId: string; expectedRevision: number }
  | { kind: "respond"; requestId: string };

type Decision<Intent> =
  | { kind: "available"; intent: Intent }
  | { kind: "blocked"; reason: string; recovery?: string };

type Receipt =
  | { kind: "accepted"; operationId: string }
  | { kind: "rejected"; operationId: string; reason: string }
  | { kind: "uncertain"; operationId: string };
```

- [ ] Prototype a pure decision function and a small provider exposing **state, actions and metadata** through selectors. Supply one initial draft, current host facts and a submit handler. Keep document types aligned with the editor. Treat the sketch’s `EditorDocument` as a placeholder for its immutable snapshot. No global current composer.
- [ ] Let consumers update typed payload data atomically alongside document changes, capture a snapshot and restore or reset explicitly. Treat payloads as immutable values. Validate data at restore. Store versioned projections through a host codec. Keep opaque request metadata separate from authored data. Do not introduce an untyped feature registry.
- [ ] Derive each action from supported capabilities and scoped reasons. Stable reason codes drive localized copy and recovery. Hide unsupported actions, disable temporarily blocked ones. Recheck capability, destination and operation identity after asynchronous validation. If the active scope changed before dispatch, cancel and retain the draft. Never read a replacement destination from live UI after capture.
- [ ] Have submit receive the captured snapshot, intent, operation ID and cancellation signal and return a correlated receipt. Acceptance means ownership transferred, independently of response completion. A lost receipt triggers reconciliation using the same operation ID. Stop, approve and retry require explicit actions. Enter never implicitly stops a run or grants permission.
- [ ] Keep optional behavior composable. The queue owns editing and ordering. The response flow supplies its own answer snapshot and request ID. The execution selector supplies a destination reference. The upload owner supplies eligible resource IDs. The core sees the same capture and decision contract. Prove a minimal text consumer and a remote coding consumer without adding domain fields to Root.

### Execution destination and scope

- [ ] Allow the host to omit the picker, lock a thread to a known destination, or offer local computer, named remote computer, VPS and managed sandbox. Show the effective destination near Send and on queued items. Distinguish a machine mentioned in the prompt from the machine that will execute it.
- [ ] Keep catalog state (loading, empty, ready, failed), candidate selection and committed binding separate. Host resolves account, environment ID, workspace or worktree and a binding revision. A sandbox lease may expire even when its label is unchanged. Show connecting, preparing, ready, offline, access denied, expired and removed with appropriate retry, reconnect or choose-another actions. Keep transport and provisioning out of core.
- [ ] On switch, save the old draft, invalidate searches and preview conflicts before committing. For a pinned thread offer a new scoped draft. For portable drafts require explicit transfer of text and compatible settings. Reauthorize files, context, skills, models and tools. Do not copy secrets, forward local paths, reupload private files or silently fall back to another machine. Cancellation restores the old binding.
- [ ] Pin the binding to uploads, queue items, stashes, pending questions and requests. A changed binding invalidates readiness. Pause affected dispatch until revalidated. Late results belong to the old scope. Retargeting a queued item requires an explicit edit and new revision. Validate the actual destination server-side before execution.

### Uploads and context

- [x] Keep validation separate from upload attempts. The store exposes `queued`, `uploading`, `processing`, `done`, `error` and `canceled`. The manager maps them to `pending`, `ready`, `failed` or `missing` and exposes `blockers()`. Ignore stale and post-completion progress.
- [ ] Add host checks for expired or forbidden resources and distinguish retryable failures from terminal ones. Preserve the existing upload statuses for transport state.
- [ ] Track local preview, remote usability and lifetime independently. A thumbnail may fail while a file remains usable. A reference can resolve without uploading. Aggregate blockers per intended operation and show which item needs action. Recheck expiry on restore and dequeue. Only allow offline staging with durable resources and host consent.
- [ ] Context references can be resolving, resolved, stale, unavailable or forbidden. Compaction has its own pending, running, failed and complete states tied to a context revision. Keep pinned sources visible and reject results for replaced context. Avoid blocking unrelated answer submissions.

### Menus and submenus

- [ ] Use Base UI for picker trees and Tiptap for inline queries. Keep one active interaction owner per event. Represent nested navigation by the open ancestor path and active item per level where coordination is needed. Let the menu primitive own ordinary focus movement. Distinguish highlight, provisional choice and committed setting.
- [ ] Handle query loading, refreshing with previous results, ready, empty, error and pending selection per level. Scope requests by destination, parent choice and query generation. Closing a parent cancels descendants. Switching model invalidates the old effort submenu. Ignore late responses and retain highlights by stable ID only when valid.
- [ ] Test portal focus, RTL open and close keys, disabled rows, touch back, outside click, Escape closing one level and focus returning to the trigger. Dismissing an inline query suppresses reopening on caret movement at the same match. Never let a submenu key also select a suggestion or submit.

### Prompt preferences and constraints

Resolve application defaults, saved user preferences and per-surface overrides in that order. Intersect the result with host policy and current capabilities. Explain unavailable choices. Persist personal preferences separately from per-request settings. Resolve the effective preference at the key event, then freeze the chosen intent.

| Setting | Proposed default and alternatives | Owner |
| --- | --- | --- |
| Submit shortcut | Enter sends, Shift+Enter breaks. Offer Mod+Enter to send with plain Enter for newline, or button-only with no keyboard submit chord. Preserve accessible button activation. | Editor preset and scoped hotkeys |
| Busy follow-up | Queue when supported, otherwise wait. Allow explicit steer or always wait. Offer a configurable alternate shortcut only if unambiguous. Never silently steer. | Host preference and decision function |
| Editing and paste | Markdown enabled, literal paste available, optional large-paste conversion with a visible choice. Preserve code indentation and block-specific keys. | Editor policy and intake adapter |
| Recall and suggestions | Configurable history, queued-edit shortcut, prediction, completion key, mentions and slash sources. Preserve Tab traversal unless an offered completion is active and enabled. | Interaction parts |
| Files and context | Accepted kinds, per-file and aggregate limits, attachment-only eligibility, upload timing, clipboard and drop scope, automatic context inclusion. | Host policy |
| Persistence and privacy | Draft recovery, retention, private spaces, cross-tab conflict handling and permitted history. Honor the strictest applicable restriction. | Storage adapter |
| Presentation | Min and max rows, compact controls, autofocus, click-to-focus, dynamic placeholder, queue expansion, hints, motion and status announcements. | Styled composition and accessibility preferences |
| Request settings | Destination, provider, model, effort, permission mode, tools, skills, context and media options. Include effective choices in the request snapshot. | Typed host payload |

- [ ] Extend the current plain-Enter preset only when wiring phase 3. Test changing the shortcut without rebuilding the editor or resetting Undo. IME and popup handling take priority. In code blocks preserve ordinary Enter. Offer a visible send control on touch. Rebind conflicting alternate-send chords and update hints from the active binding.
- [ ] Test two prompts with different settings, preference changes during queue edit and a denied host override. Never reinterpret already queued intent when defaults change.

### Media creation state

- [ ] Keep output mode (text, image, video) separate from attached media types. Query capabilities by destination, provider and model. Represent unresolved, unsupported, valid and conflicting options. Keep candidate edits distinct from committed settings. On a model change preserve compatible values and review losses before applying defaults.
- [ ] Separate input readiness (reference images, masks, first or last frame, source video), settings validation, optional cost estimate or quota confirmation and job lifecycle. Invalidate estimates on relevant edits. A job may be queued, generating, preparing previews, partially complete, complete, cancelled or failed. Track outputs by job and artifact ID. A failed preview need not fail the job.
- [ ] Allow multiple jobs only through host capabilities. The app maps job capacity to allowed operations. A generating image does not automatically block a text draft. Editing a prior generation copies its settings into a new draft. Never mutate the running job.

### State transition tests

| Given and event | Expected invariant |
| --- | --- |
| Prompt upload fails while an unrelated question opens | Valid answer can submit with its own attachments. Suspended prompt retains the failed file. |
| A sandbox expires after validation or while queued | Dispatch pauses and identifies the stale destination. No implicit local fallback. |
| A → B → A while the first upload or lookup is pending | A matching label or scope alone cannot admit the stale attempt. |
| A question expires during answer submission | Preserve recoverable answer content. Never route it to a new question or regular send. |
| Queue edit, active run ends and a second client reorders | Hold the edited item, reconcile revisions and preserve scratch content. |
| Empty busy draft, invalid busy draft, then valid busy draft | Stop stays explicit. Show the blocking reason or available queue or steer action without coercion. |
| Streaming starts before acceptance, then a late receipt arrives | Clear only the matching generation once. Do not release another item until authoritative readiness. |
| Settings submenu open during model refresh and IME confirmation | No parent action or submission. Close invalid descendants and return focus safely. |
| Image job running, next draft changes to video | Keep the image settings pinned. Validate video duration, audio and cost against the new model only. |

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

- [ ] For a new turn, validate nonempty content, supported attachment-only sends, pending uploads, final transcription, references, model compatibility and permissions before any dispatch. Recheck at queue drain. Reject stale events by scope and request ID. Never auto-send text typed while waiting.
- [ ] Allow host-supplied localized placeholders for empty chat, follow-up, queued follow-up, waiting, missing context, listening and transcription. Provide a persistent accessible label and announce meaningful transitions once. Never replace typed content or announce each stream token.
- [ ] After a response, choosing a suggested answer fills the draft as one undoable edit and returns focus. If a draft exists offer insert, replace or cancel. Preserve context unless explicitly removed. A suggestion never submits or answers a pending questionnaire implicitly.

### Queue and history

- [ ] Keep each queued snapshot immutable with a stable item ID, revision, scope and delivery state. Support enqueue, edit, save, cancel edit, remove, move earlier or later and explicit send now where allowed. Preserve the working draft separately during edit. Pause dispatch of the item being edited. On conflict, show the newer state and let the user recover their edits as a draft.
- [ ] Drain one eligible item at a time in visible order after the host confirms readiness. Lock an in-flight item. Retain failed items with retry and removal. Do not silently skip a blocked item, resend on remount or treat Stop as permission to drain. Keep interrupt, steer at a safe boundary and ordinary queueing distinct.
- [ ] Provide keyboard and pointer reorder, visible buttons, position announcements and focus retention by ID. Test first, last, only and removed rows. Restore the pre-edit draft and caret on save or cancel. Keep sent history read-only until recalled into a new draft.

### Questions and permissions

Track each request independently. An incoming request can be deferred during typing, presented, collapsed, responding, resolved, expired or withdrawn. Each step retains untouched, incomplete, invalid or valid input and any answer-specific attachments. A rejected response returns to the same step with errors. Approval decisions use the host’s dedicated authorization path. Never serialize an approval as ordinary prompt text.

- [ ] Present a question inside the composer frame, switching to the requested single choice, multiple choice, free text or mixed flow. Use QuestionnaireForm, its field errors and one step indicator. Respect required, optional, custom answer, back, skip and final review rules. Single-choice selection may advance, with final submission explicit.
- [ ] If a question arrives mid-composition, announce it and defer the switch until input composition finishes and typing pauses. Preserve draft, selection, files and unfinished answers by interaction ID. Order concurrent requests deterministically. Handle expiry, cancellation, rejection and resolution in another tab without applying an answer to a later question.
- [ ] Show requested tool, target, impact and allowed decisions in a separate approval body. Changing the default permission mode never approves a pending request. Resume the previous draft and focus after resolution. Keep collapsed requests discoverable and block unintended prompt submission.

## Keyboard contract

Reviewed `Packages/hotkeys` at `a3fc3ae3`, its React provider and scope guide, the installed React Hotkeys and core skills, [modal scopes](../packages/ui/src/lib/modal-hotkeys-scope.ts) and [player shortcuts](../packages/react/src/video-player/hotkeys.tsx). Use TanStack Hotkeys for named app and composer actions. Reuse the app catalog for remapping, localized Kbd hints, accessible labels and shortcut help. Target the active instance. Suspend inactive registrations before they consume events.

| Key or gesture | Web behavior |
| --- | --- |
| Enter / Shift+Enter | Tiptap accepts an active suggestion first. Otherwise follow the [submit preference](#prompt-preferences-and-constraints) and block editing rules. Questionnaire controls retain native keys. |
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

**Draft API, decided 2026-12-18.** `Composer.Root` takes two opt-in props and stays storage-agnostic:

- `restoreDraft?: () => unknown | Promise<unknown>` is called once per scope, in an effect after the editor exists, so the server never runs it. The value goes through `readComposerDraft`; a missing, malformed or stale-version draft, a document the schema rejects, a throw or a rejection does nothing. It applies only while the reader has not edited, replaces `defaultValue`, and stays out of Undo.
- `onDraftChange?: (draft: ComposerDraft | null) => void` receives `{ version, document }` after each edit, and `null` when the draft is emptied or an accepted send clears it. A rejected or uncertain send keeps the draft, so no `null` follows. Restoring does not report back.
- `ComposerDraft` and `readComposerDraft` live in `core.ts` (server-safe). The document is the editor JSON, so mentions, references and attachment references round-trip. Raw files, audio, transcripts and approvals are never part of it.

The host owns keys, storage, Pacer and navigation. The website debounces writes with `useDebouncer`, flushes on `onBeforeNavigate` (links, back and forward), `pagehide` and a hidden `visibilitychange`, and moves the new-chat draft to the chat's id when the URL takes it. Each record carries the edit time; `null` becomes a timed deletion marker, so a late or cross-tab write of older text loses. Storage errors are caught and ignored.

An attachment restores as its reference. Its upload is gone after a reload, so the card shows it as unavailable and Send stays blocked until the reader removes it, rather than dropping it silently. Restoring the website's text files would need an upload store that adopts a known id and result; that is deferred.

Rejected: a storage adapter prop (`draft={{ load, save, remove }}`), because flush timing, keys and deletion markers depend on the host's router and storage, so the library would either own them badly or need more options; a built-in debounce, which would add Pacer to `@erbium-ui/react` while the host already needs its own flush; an imperative `useComposerActions().restore`, which leaves every host to repeat the after-hydration and not-yet-edited checks; and reusing `onDocumentChange` with `onClear`, which hands hosts ProseMirror nodes, no version and no notion of an empty draft. TanStack AI's storage adapters persist transcripts, not drafts, and Base UI has nothing here.

- [ ] Enable draft recovery in the app for permitted scopes ([28 A1](./28-agent-experience.md#1-never-lose-what-was-typed); today switching chats loses the text). Keep browser storage opt-in in the library. Save through Pacer during edits and flush the latest immutable snapshot **before** route or scope changes, including back/forward and a transition from a new chat to its assigned ID. Use visibility and page-hide as best-effort fallbacks. Do not depend on unmount or a network request during unload.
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

- [x] Share intake across picker, paste and drop. Validate per batch and report duplicates separately. Keep progress and preview URLs in the upload store.
- [ ] Expose localized rejection reasons through the editor integration, which currently returns filenames. Check draft-wide count and byte limits across repeated batches. Add explicit Cancel and Reattach actions, a thumbnail fallback and accessible recovery for missing resources. Decide file-only eligibility per host.
- [ ] Keep direct R2 upload in a separate host milestone. Authorize a scoped object, upload with progress and abort, verify completion on the server and return a durable handle. Reconcile retries and clean up abandoned objects. Test with a fake adapter first. Never persist signed URLs in editor JSON.
- [ ] Keep quotes editable and removable. Support file paths, selected code and line ranges, terminal snapshots, document links, plugin references and future project context. Show source and scope. Recheck access, size and availability before sending.

### Drafts, prefetch and coding agents

- [ ] Add opt-in localStorage after hydration. Key by user, workspace or space, project and chat or new-draft ID. Save versioned JSON, safe context and durable attachment IDs with Pacer. Flush on switch, protect newer generations across tabs and recover from quota, corruption and unknown versions. Do not store raw files, local paths without consent, tokens or secrets. Allow private spaces to disable persistence.
- [ ] Keep prompt history, named stashes, pending requests and queued follow-ups separate from Undo. Preserve the unsent draft when browsing history. Limit recall to caret boundaries with no popup. Test queue edit, reorder, cancellation, rejection and Stop.
- [ ] Add project, repository, branch, worktree, agent, model, effort and permission controls only when supplied by the host. Pin scope at dispatch. On retarget, revalidate references, invalidate stale results and require a decision about incompatible draft items. Never silently run against another checkout.
- [ ] Use an app adapter for TanStack AI. Translate versioned parts on both new and existing chat paths and in replay. Correlate send, acceptance, streaming, Stop and failure by request ID. Retain the draft on ambiguous delivery and support idempotent retry. Keep streaming available alongside the next draft. Separate send, queue and steer policies.
- [ ] Reserve a voice control and a mapped insertion target. Keep partial transcripts transient. Commit final text as one undoable edit only if the original scope and range remain valid. Handle cancellation, permission denial and manual typing. Defer recording and transcription.
- [ ] Evaluate intent-based recommendations only after local recent items work. Treat Jev as an unverified candidate until the exact product, data boundary, latency and cost are known. Allow opt-out, avoid shipping private draft text by default and require explicit acceptance. Recommendations never execute a plugin or submit.

See [editor work](./25-editor.md), [chat and docks](./20-chat-experience.md) and [files and session UI](./11-files-and-session-ui.md). Turbopuffer and dedicated performance work remain deferred.
