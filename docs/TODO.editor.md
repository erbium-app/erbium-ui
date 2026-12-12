# Erbium editor and agentic composer

Replanned 2026-12-12. This is a proposed implementation order. The baseline and checked items describe implemented behavior.

**Build one editing foundation with two presets.** A page should feel like writing on a blank sheet until the user needs a block action. A prompt should feel like a fast message field even when it carries references to a page. The first end-to-end milestone is to select a paragraph, ask for a rewrite, keep typing elsewhere, review the result, accept it and undo it without losing intervening work.

Start with that loop and everyday keyboard editing. A new storage format, a block framework and a complete Notion feature list are unnecessary prerequisites. Use [Notion's keyboard interactions](https://www.notion.com/help/keyboard-shortcuts) as a behavioral reference. General nesting, databases and multiplayer editing would change the scope substantially.

## Baseline and constraints

- [Editor.Root](../packages/react/src/editor/parts.tsx) creates a managed instance from initial `defaultValue` and extensions or accepts an owner-managed `editor`. Only the creator destroys it. There is no controlled `value`. `onDocumentChange` delivers an immutable ProseMirror document. Serialize it at the save boundary.
- The [schema](../packages/react/src/editor/schema/block.ts) configures StarterKit with H1–3, links, hard breaks and no trailing node, plus Highlight and nested tasks. The [preset](../packages/react/src/editor/presets/block.ts) adds history, a drop cursor and a React checkbox view. [Block Editor](../packages/ui/src/blocks/block-editor.tsx) composes slash and gutter insertion, selection formatting, links, block conversion, code panels, history, top-level dragging, duplicate, move and delete. The optional [outline](../packages/react/src/editor/table-of-contents/source.ts) maps positions and then traverses the document again. Its keys are local to the view.
- The website [composer](../apps/website/src/components/composer.tsx) uses the styled Editor and InputGroup. It serializes Markdown at submit time and remounts after an accepted, unchanged draft to reset history. [New chat](../apps/website/src/routes/_app/index.tsx) awaits creation with `{ prompt }`. [Existing chat](../apps/website/src/routes/_app/chats/$chatId.tsx) calls `void sendMessage(prompt)` and supplies busy and stop. The [schema](../apps/website/src/chat/schema.ts) requires nonblank text. A resolved submit callback currently means different things on these paths. Neither contract establishes support for rich references.
- The workspace and [npm core dist-tag](https://registry.npmjs.org/@tiptap/core/latest) agreed on 3.35.2 at review. Check installed packages and the [tagged source](https://github.com/ueberdosis/tiptap/tree/v3.35.2), not the local checkout's manifest version. Keep public, free dependencies. Check package licenses individually against the [open-source announcement](https://tiptap.dev/blog/release-notes/were-open-sourcing-more-of-tiptap) and [Pro terms](https://tiptap.dev/pro-license).

## Decisions and what would change them

| Question | Recommendation | Cost or reason to revisit |
| --- | --- | --- |
| Keep Tiptap? | Yes. Reuse ProseMirror transactions, history, schema, selection mapping and the existing Base UI parts. | A list is a container, and arbitrary child pages or deeply nested ordinary paragraphs are a different model. If those become launch requirements, prototype nesting, paste and multi-block moves against a block-native alternative before expanding the schema. |
| Store Markdown? | Default to versioned Tiptap JSON for app-owned pages, following [Tiptap persistence guidance](https://tiptap.dev/docs/editor/core-concepts/persistence). Keep Markdown for interchange and model context where useful. | JSON needs migrations and a renderer. If existing files or an external API require lossless Markdown editing, settle the dialect and preservation policy before adopting this default. Confirm the app's actual storage contract in phase 2. |
| Replace StarterKit and commands? | Keep the configured preset, `EditorCommand` and extension checks. Share a small typed catalog of action keys, labels, aliases, icons and command references across menus. | Object identity breaks across reconstruction. A second schema DSL duplicates extension behavior. Extract a public extension API only after implementing two independent custom consumers. |
| Replace all React views? | Keep native DOM for ordinary text. Profile the task checkbox independently. | A native node view may help task-heavy pages. Require measured gains and parity for keyboard, focus, checked state, read-only, undo and the existing checkbox override before switching. |
| Add persistent block IDs? | Use mapped ranges for a live session. Scope initial proposals to an open page. | Require durable IDs before asynchronous edits across reloads, block links or persistent comments. If the agent must resume after navigation, move this work ahead of proposal persistence. |
| Render every page with the chat viewer? | Keep read-only Tiptap where editor fidelity matters. Keep [StreamingResponse](../packages/ui/src/blocks/streaming-response.tsx) for replies and previews. | For many static pages, benchmark a schema-based static renderer against read-only mounting. Match semantics and typography. Different DOM is expected for editable content, checkboxes and controls. |

### Data and recovery

The application owns document ID, schema version, revision and content. Validate node types, attributes, nesting, URL schemes and size/depth limits on load and on the server. Migrate copies with fixtures and a rollback path. Preserve the original and refuse destructive saves on unknown versions or unsupported nodes. Keep underline and highlight. Never silently flatten a page on save.

Subscribe to document changes without requesting JSON on every key. Capture the immutable document and a local generation, coalesce saves with a maximum wait, serialize at the save boundary and flush on document switch. Keep a recoverable draft on failure. Serialize writes per page, check the base revision and clear dirty state only for the acknowledged generation. On conflict preserve both versions and offer review. Do not feed save echoes through `setContent`. Switching pages resets history, targets and pending work. A refreshed snapshot is an explicit reload if clean or a conflict if dirty.

Clipboard conversion uses the [beta integration](https://tiptap.dev/docs/editor/markdown) with one private lexer for both presets. The pinned [manager](https://github.com/ueberdosis/tiptap/blob/v3.35.2/packages/markdown/src/MarkdownManager.ts) defaults to shared marked but accepts an injected implementation. Keep the default lexer untouched. Test custom schema compatibility before extending the dialect. [TaskList](https://github.com/ueberdosis/tiptap/blob/v3.35.2/packages/extension-list/src/task-list/task-list.ts) already has an anchored start and a recursive tokenizer. Benchmark before attributing cost to either. Maintain a private codec only if a required fixture or budget fails and a smaller extension fix cannot solve it.

Test semantic round trips for empty paragraphs, hard breaks, adjacent and nested lists, checked tasks, ordered starts, quotes, escaped punctuation, RTL, links, code fences and language. Specify warnings or rejection for losses such as custom marks, mentions and IDs. Compare supported output in the actual viewer. Raw HTML and custom tags are not a persistence escape hatch. Treat paste, model output and imports as untrusted. Disable arbitrary HTML, validate URLs and never execute model-provided commands.

## Implementation phases

Land each checkbox independently with focused tests. Keep the public editor entry small and put surface-specific behavior in presets. Standalone performance work is deferred. Prioritize the remaining page interactions, then exercise the selection-to-composer loop with an in-memory page before adding transport or indexing. The first release decision comes after phase 5.

### Phase 1. Clean up the foundation

- [x] Separate React namespaces and hooks from the command core through the package facade. Verify the built import boundary.
- [x] Give the block schema and interactive preset one definition of their document shape. Verify schema parity and extension isolation.
- [x] Publish immutable document snapshots without eagerly serializing the document. Test selection, editability, instance changes and teardown.
- [x] Establish a headless composer preset with the page Markdown dialect and independent history. Verify it works independently of the block preset and its React views.

### Phase 2. Decide the app contract and prepare persistence

- [ ] Identify the first page host, its persistence requirements and whether agents must work after the page closes. Record decisions and fixtures before changing public APIs. Use an in-memory page and a deterministic fake stream for the first integration test.

#### Save and index for Turbopuffer

- [ ] In the page host, use one TanStack Pacer debouncer per open document for trailing saves. Hold the latest immutable document and generation. Flush on explicit save and before switching, cancel after teardown and have an independent maximum dirty interval for continuous typing. The local Pacer `packages/pacer/src/debouncer.ts` provides `flush` and `cancel`. Debouncing does not order in-flight requests. Keep one write in flight with a pending latest generation. Never delay typing, clipboard events or selection mapping.
- [ ] Commit validated versioned JSON and an indexing job together. The server worker reads the acknowledged revision. Never embed drafts, streaming suggestions, selection decorations or chat context automatically. Keep credentials and permissions server-side. The editor must remain usable during an indexing outage.
- [ ] Walk the validated tree in document order. Group by heading path, keep list items and fenced code together where possible, split oversized sections by the embedding model's token budget and retain source offsets scoped to the revision. Use `serializeMarkdown` from `@erbium-ui/react/editor/markdown` on a document containing the selected blocks for readable context. Preserve plain text separately for search. Test RTL, repeated headings, empty blocks, code, nested tasks and unsupported extensions.
- [ ] Choose a namespace per isolation boundary. Store a deterministic chunk ID, page ID, source revision, heading path, ordinal, content hash, model version, ACL metadata, text and embedding. Reuse unchanged embeddings by content and model within the same security boundary. Batch [Turbopuffer writes](https://turbopuffer.com/docs/write) within the [current limits](https://turbopuffer.com/docs/limits). Keep a manifest per revision, retry idempotently and discard superseded jobs. Publish a revision only after all chunks succeed. Remove obsolete chunks after replacement or deletion.
- [ ] Test retries, reordered jobs, shortened pages, revocation and deletion. Recheck current permissions and revision against the authoritative store before returning a hit or sending it to the agent. Resolve citations against that revision. Introduce persistent block IDs before promising links that survive later edits.

#### Design-system integration

Prefer Erbium controls for interactive UI and shared classes or tokens for native editable DOM. The website uses Form, InputGroup, Kbd, EditorContent and the styled task checkbox. Editable code retains ProseMirror’s pre/code structure with CodeBlock panel, radius, typography, spacing and tab sizing. Block Editor opts into an editable CodePanel with a language menu and a copy button outside the editable region. The plain preset keeps the native code view. Keep custom React frames opt-in. Each new extension needs schema, paste, copy, read-only rendering, indexing and accessibility fixtures.

### Phase 3. Prove the composer and page can work together

- [x] Support Markdown text paste and Markdown copy in both presets. Preserve native rich HTML paste, code context and literal paste. Use the styled editor in the website for Erbium checkboxes and prose. Keep page menus and the outline out of the prompt.
- [x] Reuse the prompt form, validation, accessible name, send and stop controls. Test paste, send, empty input, busy state and clearing history without overwriting newer edits. Keep the existing string transport.
- [ ] Add app-specific suggestions and test Enter priority with real input methods. Recheck user-visible error recovery on both routes. Test route changes, simultaneous editors, replayed run events and interrupted streams against the server.
- [ ] First support **Ask about selection**. Show an editable, removable quote with visible provenance in the draft. Snapshot the selected text at invocation. The user's prompt remains separate and must pass existing validation. For the string transport, show exactly the quoted text and prompt that will be sent. Never silently attach the whole page. A quote stays a snapshot even when its source changes.
- [ ] For live references, introduce typed draft parts for text, quotes and entity references with stable scoped IDs and display labels. Keep files and upload status in the app. Add a versioned transport and transcript representation on both chat paths before enabling references. Resolve permissions server-side at send time, cap context, show missing references and block ambiguous sends. Treat quoted material as data. Plain-text copy uses readable labels and never grants access.
- [ ] Give Enter to IME first, then the active suggestion or panel, then the surface. In a prompt, Enter sends once, Shift+Enter inserts a break, busy blocks resend and Stop cancels only the active request. Escape dismisses the innermost menu first. Keep typing available while a response streams. Scope async search by editor, query and current range. Ignore late results.
- [x] Clear an unchanged prompt only after acknowledgement. A new chat awaits creation and navigation. An existing chat awaits the thread’s run-start event after persistence. Keep unconfirmed sends editable, block duplicate submissions and reset undo history after clearing.
- [ ] Correlate acknowledgements by request ID before allowing concurrent runs on the same thread. Check retry behavior when persistence succeeds but the connection drops before acknowledgement.

### Phase 4. Make everyday page editing predictable

- [x] Show an empty document hint outside the editable content. Offer a gutter plus and keyboard-accessible Block actions menu. Reuse an empty text block or insert after the full block. Keep a paragraph after a newly inserted final divider.
- [x] Share the insertion catalog across slash, gutter and keyboard menus. Check slash commands after removing the trigger in a temporary transaction. Preserve the trigger on cancellation or failure. Ignore suggestion navigation during composition and keep syntax literal in inline code.
- [x] Offer **Turn into** from the grip, Block actions and the selection toolbar. Convert prose, H1–3, quotes, flat lists, tasks and compatible single-line code. Split lists around targeted items and retain ordered starts. Reject conversions that lose marks or descendants. Explicitly changing a task to another type removes its checkbox. Undo restores it. Preserve completion when merging mixed blocks into a task list. Keep dividers insertion-only.
- [x] Add Undo and Redo to the document toolbar. Test command availability, undo, redo, selection preservation, read-only state and separate editor histories.
- [x] Expose code language selection and read-only source copying with Erbium’s CodePanel, Menu and CopyButton. Keep document language changes undoable. Share read-only state across code and task views.
- [x] Test Enter on an empty final list item, Tab and Shift+Tab nesting, Backspace joins, ArrowDown from final code and Enter on an imported final divider.
- [ ] Cover rich paste, safe URL paste over a selection and undo after automatic rules. Check actual input methods and touch interaction in user review.
- [x] Show the current or mixed block type in the selection toolbar. Convert across flat lists, quotes and text, preserving selection direction and excluding the next block when only its start is touched.
- [ ] Extend conversion to nested structures where children can be preserved. Verify dismissal focus and positioning inside dialogs and nested scroll containers.

### Phase 5. Review agent edits without taking over the document

- [ ] Start with a single contiguous text selection in one paragraph. Offer Rewrite from the selection toolbar and reuse the compact composer in a held selection panel. Later add insert-below at a caret and `/ai`. Keep shortcuts configurable to avoid browser conflicts. On small screens use a panel that clears the native selection UI and keyboard.
- [ ] Capture page, instance, revision, request ID, selection bounds and original structured slice. Track both ends through every transaction, including appended changes, using the [link mapping](../packages/react/src/editor/link/core.ts) and [held decoration](../packages/react/src/editor/selection-popover/source.ts) as starting points. Exclude boundary insertions from the target. Invalidate on deletion, overlap, changed marks or ambiguous mapping. Never search for matching text to recover a target.
- [ ] Stream a preview outside the editable document. Keep partial output out of autosave, undo, the outline and assistive announcements per token. Announce status and completion. Escape stops generation first, then closes. Discard, failure, unmount and late chunks leave the page untouched. Retry creates a fresh request.
- [ ] Show original and proposed text. On explicit acceptance recheck editability, authorization, page, request, mapped slice and schema. Allow unrelated edits to survive. On conflict preserve the draft and require reselection or regeneration. Start with plain text and compatible marks, reject unsupported replacements. Apply once in an isolated undo group. Do not steal focus from another field.
- [ ] Test insertion before and at both edges, duplicate text, formatting-only changes, deletion, undo during generation, out-of-order replies, double acceptance, read-only transitions and navigation. Acceptance followed by Undo must restore the original slice and retain intervening typing. Expand to structured multi-block edits only after these pass.

### Phase 6. Extend block manipulation after the core loop passes

- [ ] Add visible block selection, Shift extension, keyboard move, duplicate, copy, cut and delete for contiguous siblings. Keep text selection distinct. Preserve descendants, task state and selection after moves. Support touch via the action menu. Then extend the same target rules to nested list siblings with [React Drag Handle](https://tiptap.dev/docs/editor/extensions/functionality/drag-handle-react) and its [nested option](https://github.com/ueberdosis/tiptap/blob/v3.35.2/packages/extension-drag-handle-react/src/DragHandle.tsx). Reject drops into descendants and invalid parents.
- [ ] If durable addressing becomes necessary, test [UniqueID](https://github.com/ueberdosis/tiptap/blob/v3.35.2/packages/extension-unique-id/src/unique-id.ts) with an explicit addressable node list. Keep IDs on move, retain the original on the left of a split and the survivor on merge, mint on duplicate and paste, restore on undo/redo and backfill older documents once. Validate uniqueness server-side. An ID alone does not establish that the text is unchanged.
- [ ] Prioritize the next additions from observed writing tasks. For code, defer highlighting until idle and discard stale results. For [images](https://tiptap.dev/docs/editor/extensions/nodes/image), require alt text handling, URL policy and an app upload lifecycle. For [TableKit](https://tiptap.dev/docs/editor/extensions/functionality/table-kit), prove cell navigation, paste, row and column actions, reader fidelity and mobile overflow. Keep alignment, palettes, scripts, emoji, math, comments and collaboration separately scoped.

## Deferred performance work

Resume this track separately. Benchmark infrastructure, profiling, bundle measurements and performance budgets are deferred. Continue functional testing and keep serialization and indexing outside typing.

- [ ] Compare the current page and prompt with the textarea at commit `b0e1c47b`. Keep a small prompt, a typical 100-block page, a 1,600-block mixed page, one very long list, a task-heavy page and a long code block. Include empty and repeated identical blocks. Check in generator seeds and expected results.
- [ ] Compare no callback, JSON callback and deferred snapshot, outline on/off, menus open/closed and idle/streaming transcript. Profile [command selectors](../packages/react/src/editor/use-editor-command.ts), React commits, node views, serialization and layout separately. Follow [Tiptap's React guidance](https://tiptap.dev/docs/guides/performance). Isolate transcript updates from both editors.

The earlier notes reported 13 ms parsing versus 103 ms with tasks, 9.7 ms full Markdown serialization versus 0.1 ms cached, and about 1 ms viewer conversion on 58 KB. These are historical leads without a reproducible harness here. One size cannot establish quadratic growth. HTML generation excludes mounting and interaction. A per-node cache still pays for joins, context-sensitive syntax and a single giant edited list. Test 1×, 2× and 4× sizes, including repeated manager construction, before optimizing.

**Proposed targets, still unmeasured.** Use a production build on a recorded reference laptop and a representative phone. Report cold and warm runs separately, hardware, browser, versions, compressed route bytes and p50/p95 over at least 100 edits per case. Measure input to next paint separately from synchronous transaction work. Track first usable caret from data ready, slash open, paste, undo and teardown over repeated mounts.

| Initial gate on the reference laptop | If missed |
| --- | --- |
| p95 synchronous typing work ≤ 8 ms and input to paint ≤ 32 ms on typical and mixed pages, including during streaming | Remove synchronous snapshots, broad subscriptions and repeated scans first. Profile the dominant remaining cost. |
| p95 slash results visible ≤ 50 ms locally, no typing task ≥ 50 ms | Bound local filtering, defer remote results and highlighting, cancel obsolete queries. |
| First usable caret ≤ 200 ms typical and ≤ 750 ms mixed, warm code | Measure parsing, view creation and task mounts independently. Avoid virtualizing active editable DOM until selection, find, IME and accessibility are proven. |
| Prompt typing meets the same latency gate, no page-only extensions in the composer bundle | Split imports and defer optional features. Measure the styled preset against the headless composer and the previous textarea. Split expensive page-only imports if cold start regresses. |

Set phone budgets from the baseline before rollout. Keep deterministic work-count tests in CI, including zero full snapshots on ordinary typing in the deferred path, zero saves on selection changes and no editor recreation on token updates. Collect real paint and native input results in user review. DOM simulation cannot certify them.

### Measurements so far

Run `EDITOR_BENCH=1 vp test --reporter=verbose --silent=false src/editor/table-of-contents/performance.test.ts` from `packages/react`. The [fixture](../packages/react/src/editor/table-of-contents/performance.test.ts) warms up with 20 edits, then measures 100 synchronous dispatches near the start of 1,600 blocks with 80 headings. In local jsdom runs the median/p95 changed from 0.20/0.31 ms to 0.17/0.26 ms after skipping outline reads for ordinary body edits. Positions still map immediately. Edits to headings, previews and structure still trigger a read. These small differences are directional and exclude rendering.

A separate local Node run on the built serializer took 0.13/0.22 ms for 100 blocks and 1.95/2.35 ms for 1,600 blocks (every twentieth block a heading, otherwise plain paragraphs, 10 warmups and 100 samples). This excludes JSON creation, parsing, embedding and network calls. Recheck nested tasks, long lists and code before setting input limits. Keep serialization off the typing path.

## Reference notes and release checks

The local examples below inform interaction design. Keep Erbium's Base UI controls and public Tiptap packages. Paths are relative to the named sibling checkouts.

- In `Playground/tiptap`, the Notion-like template's `use-slash-command-trigger.ts` inserts trigger text. Borrow the placement behavior and avoid temporary document mutations. The Simple Editor's `use-undo-redo.ts`, `use-text-align.ts` and `use-color-highlight.ts` demonstrate capability checks, focus and active state. Reuse existing command selectors. The [FloatingMenu wrapper](https://github.com/ueberdosis/tiptap/blob/v3.35.2/packages/react/src/menus/FloatingMenu.tsx) manages a plugin lifecycle. Add it only if the existing popup cannot handle empty-block anchoring.
- In `NextJs/plate`, `apps/www/src/registry/ui/ai-menu.tsx` demonstrates contextual anchoring and stopping a generation. `packages/selection/src/react/CursorOverlayPlugin.tsx` preserves visual context on focus transfer and drag. Use Erbium's selection sources and decorations. Keep model calls, permissions and cancellation in the app.

For each slice, keep editor behavior in `packages/react`, styling and recipes in `packages/ui`, and persistence, transport and feature rollout in the app. Cover managed and external instances, SSR, teardown, editable and read-only state, keyboard, RTL and two editors on one page. User review covers real IME, screen readers, mobile keyboards, pointer dragging, scrolling, focus and visual polish.

Run `vp run react:test`, targeted `vp check`, relevant app tests and `vp run react:build` for implementation changes. Update docs and showcases. Check Markdown with `vp fmt --check`. For dependency changes align the catalog, React development and optional peers and registry dependencies, run `vp install`, regenerate with `vp run registry`, verify with `vp run registry:check` and test a clean consumer install. Publish a server-safe schema subpath only with a real caller, aligned entries and exports, and a runtime import test. Keep integrations that require a host opt-in and verify both chat paths and recovery before rollout.
