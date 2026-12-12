# Editor API for pages and an agentic composer

Research and proposed changes against `49de84e7`. No new API in this document has shipped. The next implementation round covers **E1–E6 only**. Build a reusable composer later, after two small fixtures prove the editor contracts.

**First test to write.** Open a page and a prompt side by side. Type `/hea` on the page and choose Heading 2. Type `@src/ed` in the prompt and choose a file with Enter. The prompt must contain one reversible reference, send nothing and keep focus. The next plain Enter may request submission. Undo in either instance must leave the other untouched.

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

- [ ] Verify accent-insensitive matching, prefiltered server results, stale completion and disabled-row navigation in the same editor fixture.
- [ ] Keep provider status and selection accessible without moving focus into a second input.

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

### E1. Make the prompt preset usable from styled UI

- [ ] Add a styled entry for [the composer preset](../packages/react/src/editor/presets/composer.ts). Today [the website](../apps/website/src/components/composer.tsx) calls [createEditorExtensions](../packages/ui/src/editor/editor.tsx), which always builds the block preset. Allow the same optional Erbium task checkbox view in the prompt. Keep the default headless preset usable without React views or a DOM.
- [ ] Share the existing block schema and Markdown dialect. Install history and clipboard once per instance. Keep the outline, drag handle, whole-block shortcuts, page insertion palette and code panel on the document surface. Do not silently drop rich content already accepted by prompts.
- [ ] Test simultaneous managed and external editors, read-only transitions and teardown. Switching chat scope resets the draft history explicitly. Changing result arrays, status, model or attachment progress must leave the instance, selection and undo stack intact.

### E2. Give keys one owner

- [ ] Reproduce the current conflict. The website uses `onKeyDownCapture` to submit before [the suggestion plugin](../packages/react/src/editor/slash-menu/plugin.ts) sees Enter. Move submission to an opt-in prompt keymap after active suggestions and before ordinary paragraph splitting. Keep form validation and actual submission in the host.
- [ ] Check IME composition first, then the innermost open panel, then suggestions, then the surface. While a trigger is loading, empty, failed or disabled, Enter cannot send the query. Escape dismisses one layer, keeps literal text and does not reopen on an unrelated transaction. Arrow navigation must skip disabled rows and keep the caret in the editor.
- [ ] Prove Enter sends once, Shift+Enter inserts a break, key repeat never resends, and an editable draft remains available while streaming. Decide explicitly how Enter behaves in prompt code and lists. Preserve page keyboard rules and Tab navigation. Test inside a form, drawer and dialog, with two editors and a real IME in user review.

### E3. Extract the suggestion interaction from the slash command

- [ ] Split [slash-menu/plugin.ts](../packages/react/src/editor/slash-menu/plugin.ts) and [parts.tsx](../packages/react/src/editor/slash-menu/parts.tsx) into shared trigger interaction and a small page slash adapter. Keep the existing page item catalog and command preview. Reuse the popup, listbox, positioning, active descendant and focus behavior for `@` and `/`. Do not mount competing global key handlers.
- [ ] Test two consumers before publishing the shape below. Use stable source and item IDs, independent of labels and object identity. A trigger belongs to one source per surface. Aggregate file, context and plugin groups behind one `@` source. The popup owns one active query and one highlighted ID per editor.

```ts
// Proposed fixture contract. The host supplies the scope as an opaque key.
type Query = {
  sourceId: string;
  scopeKey: string;
  query: string;
  signal: AbortSignal;
};

type Source<Item extends { id: string; label: string }> = {
  id: string;
  trigger: "@" | "/";
  items: (request: Query) => readonly Item[] | Promise<readonly Item[]>;
};
```

- [ ] Keep match range, editor identity and request generation inside the interaction. Validate all three plus scope, trigger text and editability again at acceptance. A repeated query at the same position after dismissal gets a fresh generation. Test A → B → A, identical labels, two editors, scope switches during search, removal of a provider and unmount.
- [ ] Use the installed [Tiptap Suggestion utility](https://tiptap.dev/docs/editor/api/utilities/suggestion) first. Its 3.35.2 declarations include a cancellation signal, initial items, debounce and loading. Test actual cancellation and stale acceptance. Use Pacer for host-side coalescing only where needed. Never debounce typing or stack two delays on one lookup.
- [ ] Let the app prefetch permitted recent items when a chat or space becomes active. Cache by account, space, project and provider permissions. Display cached matches immediately, refresh in the background and keep the highlighted ID if still present. Clear on access changes. Distinguish loading, no matches, failure and retry. Never fetch the whole workspace on a keystroke.
- [ ] Test email addresses, URLs, absolute and relative paths, spaces, non-Latin names, RTL, punctuation, escaped triggers, caret movement, inline code and fenced code. A slash inside `@src/editor` must stay in the file query.

### E4. Separate document edits from agent actions

- [ ] Prove three outcomes with fixtures. A page slash result runs a synchronous editor command. A file result replaces only the matched range with one inline reference. An action result requests a host operation such as opening a picker. Do not force all three through `EditorCommand.apply`.
- [ ] Keep the existing preview and atomic commit behavior for edits. Check capability without side effects. An action gets a stable ID and a snapshot of its arguments. The host can decline it. Keep the trigger on cancellation or rejection. For asynchronous completion, revalidate the original match or leave newer text alone. Undo must never rerun an external action.
- [ ] Distinguish selecting a plugin as context from invoking an operation. An inline plugin reference is inert. A slash action may configure the draft or open a confirmation panel. Typed, pasted, restored or model-generated text can never authorize execution.

### E5. Prove an optional inline reference and clipboard policy

- [ ] Use one fixture-only inline atom with `kind`, `scopeId`, `id` and a readable label. Test file, document, context and plugin examples without separate node implementations. Keep live results, icons, object URLs, permissions and file bytes outside its attributes. Promote the extension only after keyboard and serialization tests pass.
- [ ] Test adjacent tokens, marks around a token, left/right traversal, deletion, spacing before punctuation, selection replacement, Undo/Redo, read-only rendering and restoration of unresolved references. A page without the extension must still render the fallback label on paste.
- [ ] Audit [Markdown conversion](../packages/react/src/editor/markdown/core.ts) before adding any node. Its manager uses the default schema even when the editor accepts extra extensions. Supply an explicit readable fallback on copy and model export. Preserve references in versioned JSON. Keep the page server reader strict. Test that unknown content cannot disappear silently.
- [ ] Prefer native same-editor rich copy if it preserves safe identities. Before adding a custom MIME type, prove a failing fixture. Treat all pasted metadata as untrusted. Bound size and part count, re-resolve IDs in scope, and degrade unsupported or foreign references to labels. Markdown, pasted HTML and plain `@name` never mint trusted IDs.
- [ ] Provide one optional file handoff for paste and drop. The picker later calls the same admission path. Decide which editor owns a drop before consuming it. Preserve text once on mixed files and text, report rejected files and keep ordinary HTML, Markdown, URL-over-selection, literal/code paste and internal block drags working.

### E6. Prove snapshot and restore boundaries

- [ ] Capture immutable document, scope and generation together before validation. A later receipt can clear only that exact draft. Track changes to quote, attachments and tools as well as text. Verify delayed validation, successful submit followed by Undo, retry and route changes. Reuse keyed remount for an explicit new history unless a failing fixture warrants a separate reset command.
- [ ] Keep [the scratchpad](../apps/website/src/components/scratchpad.tsx) and prompt as integration fixtures. The existing quote bridge holds one receiver. Test two composers and target the intended one explicitly. Do not publish a global active-composer singleton. Disable Ask on an empty selection and preserve the original source snapshot.
- [ ] Add a projection fixture yielding ordered text and reference parts plus separate context and attachment IDs. Compare the preview and outgoing parts. Preserve Markdown formatting around tokens. The existing string route may send an explicit visible quote, but it cannot silently downgrade an executable command or live reference.
- [ ] Verify server imports, two independent instances, registry installation, accessible labels, Escape, reduced motion and RTL. Check that selection-only changes never save, editor creation stays constant during streaming and ordinary typing does not serialize the document. Dedicated profiling remains deferred.

**Exit criterion.** The page and prompt fixtures share the editing primitives without importing each other. A fake source and an in-memory adapter can exercise every editor task. No production composer, storage backend, agent, model, microphone or plugin runtime is needed to pass.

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
