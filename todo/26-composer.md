# Editor API for pages and an agentic composer

The shared editor foundations are in place. Start the next round with the [remaining integration checks](#editor-work-in-commit-order), then build the [headless draft and styled block](#later-composer-backlog). The website prompt still sends strings. The inline reference exists only in tests.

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

## Later composer backlog

These tasks belong to the composer and host after E1–E6. Keep them out of the editor API.

### Headless state and styled block

- [ ] Build `@erbium-ui/react/composer` with a server-safe draft model, client parts and selectors. Start with one owner per draft and explicit reset, restore and submit transitions. Support a host-owned instance only where a second consumer needs it. Avoid parallel controlled text, Markdown and JSON props.
- [ ] Compose `Composer.Root`, context and attachment regions, input, actions, status and submit into a registry block. Put quotes and attachments above the input, picker and plugin actions below the leading edge, model and optional voice controls beside send. Place queued messages, questions and approvals in separate docks. Keep a compact mode and scroll after a maximum height.
- [ ] Reuse Form, InputGroup, AttachmentGroup, Attachment, Menu, Button, Kbd, Tooltip and status primitives. Match focus and error states, keep the input mounted through status changes, respect reduced motion and avoid stealing focus on a new suggestion.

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
