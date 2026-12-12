# Erbium editor and agentic composer

Reviewed against `8b902ae3` on 2026-12-12. This file tracks open work. Remove a task once its behavior and tests land. Keep each change small enough to review independently.

**Start with nested conversion.** Select the middle item of a nested list, change its type, undo, and verify that siblings, child blocks, marks and checkboxes survive. Use that fixture again when implementing moves.

| Order | Work | Ready to move on when |
| --- | --- | --- |
| 1 | [Everyday editing](#1-everyday-editing) | Keyboard, clipboard and menu actions agree on their targets. |
| 2 | [Block manipulation](#2-block-manipulation) | Users can move a range of siblings and undo it without losing children. |
| 3 | [Contextual composer](#3-contextual-composer) | A user can inspect, edit, remove and send a selection with a prompt. |
| 4 | [Persistence and retrieval](#4-persistence-and-retrieval) | A saved revision can be recovered, indexed, cited and revoked safely. |
| 5 | [Agent edits](#5-agent-edits) | A user can review and undo a rewrite without losing other edits. |
| 6 | [Extensions](#6-extensions) | Each enabled extension works through editing, storage, reading and retrieval. |
| 7 | [Performance](#7-performance-deferred) | Resume separately after functional work. |

Keep a shared Tiptap document model. The page exposes block actions on demand. The prompt stays compact even with context attached. Use [Notion keyboard interactions](https://www.notion.com/help/keyboard-shortcuts) as a behavioral reference. General nesting outside lists, databases and collaborative editing need separate product decisions.

## Baseline and constraints

- [Editor.Root](../packages/react/src/editor/parts.tsx) creates a managed instance from initial `defaultValue` and extensions or accepts an owner-managed `editor`. Only the creator destroys it. There is no controlled `value`. `onDocumentChange` delivers an immutable ProseMirror document. Serialize it at the save boundary.
- The [schema](../packages/react/src/editor/schema/block.ts) configures StarterKit with H1–3, links, hard breaks and no trailing node, plus Highlight and nested tasks. The [preset](../packages/react/src/editor/presets/block.ts) adds history, a drop cursor and a React checkbox view. [Block Editor](../packages/ui/src/blocks/block-editor.tsx) composes slash and gutter insertion, selection formatting, links, block conversion, code panels, history, top-level dragging, duplicate, move and delete. The optional [outline](../packages/react/src/editor/table-of-contents/source.ts) maps positions and then traverses the document again. Its keys are local to the view.
- The website [composer](../apps/website/src/components/composer.tsx) uses the styled Editor and InputGroup. It serializes Markdown at submit time and remounts after an accepted, unchanged draft to reset history. [New chat](../apps/website/src/routes/_app/index.tsx) awaits creation with `{ prompt }`. [Existing chat](../apps/website/src/routes/_app/chats/$chatId.tsx) waits for the thread’s run-start event and exposes Stop during streaming. The [schema](../apps/website/src/chat/schema.ts) requires nonblank text. A replay on the same thread still needs request correlation. Neither contract establishes support for rich references.
- The workspace and [npm core dist-tag](https://registry.npmjs.org/@tiptap/core/latest) agreed on 3.35.2 at review. Check installed packages and the [tagged source](https://github.com/ueberdosis/tiptap/tree/v3.35.2), not the local checkout's manifest version. Keep public, free dependencies. Check package licenses individually against the [open-source announcement](https://tiptap.dev/blog/release-notes/were-open-sourcing-more-of-tiptap) and [Pro terms](https://tiptap.dev/pro-license).

## Decisions and what would change them

| Question | Recommendation | Cost or reason to revisit |
| --- | --- | --- |
| Keep Tiptap? | Yes. Reuse ProseMirror transactions, history, schema, selection mapping and the existing Base UI parts. | A list is a container, and arbitrary child pages or deeply nested ordinary paragraphs are a different model. If those become launch requirements, prototype nesting, paste and multi-block moves against a block-native alternative before expanding the schema. |
| Store Markdown? | Default to versioned Tiptap JSON for app-owned pages, following [Tiptap persistence guidance](https://tiptap.dev/docs/editor/core-concepts/persistence). Keep Markdown for interchange and model context where useful. | JSON needs migrations and a renderer. If existing files or an external API require lossless Markdown editing, settle the dialect and preservation policy before adopting this default. Confirm the app's actual storage contract in phase 4. |
| Replace StarterKit and commands? | Keep the configured preset, `EditorCommand` and extension checks. Share a small typed catalog of action keys, labels, aliases, icons and command references across menus. | Object identity breaks across reconstruction. A second schema DSL duplicates extension behavior. Extract a public extension API only after implementing two independent custom consumers. |
| Replace all React views? | Keep native DOM for ordinary text. Profile the task checkbox independently. | A native node view may help task-heavy pages. Require measured gains and parity for keyboard, focus, checked state, read-only, undo and the existing checkbox override before switching. |
| Add persistent block IDs? | Use mapped ranges for a live session. Scope initial proposals to an open page. | Require durable IDs before asynchronous edits across reloads, block links or persistent comments. If the agent must resume after navigation, move this work ahead of proposal persistence. |
| Render every page with the chat viewer? | Keep read-only Tiptap where editor fidelity matters. Keep [StreamingResponse](../packages/ui/src/blocks/streaming-response.tsx) for replies and previews. | For many static pages, benchmark a schema-based static renderer against read-only mounting. Match semantics and typography. Different DOM is expected for editable content, checkboxes and controls. |

### Data and recovery

The application owns document ID, schema version, revision and content. Validate node types, attributes, nesting, URL schemes and size/depth limits on load and on the server. Migrate copies with fixtures and a rollback path. Preserve the original and refuse destructive saves on unknown versions or unsupported nodes. Keep underline and highlight. Never silently flatten a page on save.

Subscribe to document changes without requesting JSON on every key. Capture the immutable document and a local generation, coalesce saves with a maximum wait, serialize at the save boundary and flush on document switch. Keep a recoverable draft on failure. Serialize writes per page, check the base revision and clear dirty state only for the acknowledged generation. On conflict preserve both versions and offer review. Do not feed save echoes through `setContent`. Switching pages resets history, targets and pending work. A refreshed snapshot is an explicit reload if clean or a conflict if dirty.

Clipboard conversion uses the [beta integration](https://tiptap.dev/docs/editor/markdown) with one private lexer for both presets. The pinned [manager](https://github.com/ueberdosis/tiptap/blob/v3.35.2/packages/markdown/src/MarkdownManager.ts) defaults to shared marked but accepts an injected implementation. Keep the default lexer untouched. Test custom schema compatibility before extending the dialect. [TaskList](https://github.com/ueberdosis/tiptap/blob/v3.35.2/packages/extension-list/src/task-list/task-list.ts) already has an anchored start and a recursive tokenizer. Benchmark before attributing cost to either. Maintain a private codec only if a required fixture or budget fails and a smaller extension fix cannot solve it.

Test semantic round trips for empty paragraphs, hard breaks, adjacent and nested lists, checked tasks, ordered starts, quotes, escaped punctuation, RTL, links, code fences and language. Specify warnings or rejection for losses such as custom marks, mentions and IDs. Compare supported output in the actual viewer. Raw HTML and custom tags are not a persistence escape hatch. Treat paste, model output and imports as untrusted. Disable arbitrary HTML, validate URLs and never execute model-provided commands.

## Shared design and implementation rules

Prefer Erbium controls for interactive UI and shared classes or tokens for native editable DOM. The website uses Form, InputGroup, Kbd, EditorContent and the styled task checkbox. Editable code retains ProseMirror’s pre/code structure with CodeBlock panel, radius, typography, spacing and tab sizing. Block Editor opts into an editable CodePanel with a language menu and a copy button outside the editable region. The plain preset keeps the native code view. Keep custom React frames opt-in. Each new extension needs schema, paste, copy, read-only rendering, indexing and accessibility fixtures.

- Keep commands, range calculations and keyboard behavior in [the React editor](../packages/react/src/editor). Keep styled views in [UI editor components](../packages/ui/src/editor) and [Block Editor](../packages/ui/src/blocks/block-editor.tsx). Put network requests, uploads and permissions in the host app.
- Use the existing block catalog for slash, gutter and toolbar actions. Use the same capability check for keyboard and menu commands. Test read-only transitions while a popup is open.
- Reuse Erbium menus, toolbars, checkboxes, buttons, form errors and loading states. For native editable DOM, match design tokens, focus, selection, spacing, dark mode and RTL. Keep transient controls outside copied or saved content.

## 1. Everyday editing

### Nested conversion

- [ ] Extend [range detection](../packages/react/src/editor/block-type/range.ts) to identify the nearest supported container and the selected sibling interval. Test a caret, grip selection, backward range and a range ending at the start of the next item. Keep the toolbar label and enabled actions in sync.
- [ ] Extend [conversion](../packages/react/src/editor/block-type/convert.ts) for one nested list item first. Validate the replacement against the parent schema. Preserve surrounding ordered-list starts, marks, child lists and untouched task state. Disable a conversion when the target cannot hold the content.
- [ ] Cover multi-paragraph items and quotes containing lists. Decide how to handle a selection crossing depths before enabling it. An unsupported operation must leave the document, selection and history unchanged.
- [ ] Verify explicit task-to-text conversion removes only the targeted checkbox. Convert mixed text and tasks to a checklist without clearing completion. Exercise the floating menu, block menu, Undo and Redo.

### Clipboard and automatic formatting

- [ ] Run identical paste and copy fixtures through both presets using [the clipboard extension](../packages/react/src/editor/markdown/clipboard.ts). Test Markdown-only data, rich HTML with a plain fallback, literal paste, pasted inline code and fenced code. Assert document structure and exported Markdown.
- [ ] Paste a safe URL over selected text. Preserve the label and marks, apply one link and restore the original selection on Undo. Test malformed and disallowed URLs, existing links and code spans.
- [ ] Verify Undo immediately after automatic headings, lists, task markers and code fences. Check that the original typed characters are recoverable and a following Undo affects only earlier edits.

### Focus and input

- [ ] Open formatting, link and conversion menus in a dialog and in nested scroll containers. Scroll, resize, dismiss with Escape and click another field. Preserve the selection while interacting with the menu and respect deliberate focus changes.
- [ ] Review touch selection, long press, virtual keyboards, real IME composition, RTL and screen reader announcements on page and prompt. Record platform-specific failures separately from simulated DOM tests.

## 2. Block manipulation

Start with top-level siblings and reuse [existing block actions](../packages/react/src/editor/block-menu/core.ts). Coordinate gestures with [drag and drop](./22-drag-and-drop.md) and [keyboard shortcuts](./12-keyboard-shortcuts.md).

- [ ] Define a block selection with an anchor, active end and common parent. Show selected blocks without changing document JSON. Clicking the grip selects one block, Shift extends or contracts the range, Escape returns to a caret. Ordinary text selection remains independent.
- [ ] Map the range through edits. Reset it on page switch or removal of the target. Cover reverse selection, empty blocks, duplicate text, first and last blocks and two mounted editors.
- [ ] Implement move up/down and duplicate for the entire range in document order. Keep the range selected after a move and select the new copies after duplication. Disable moves beyond either boundary. Each action must undo in one step.
- [ ] Copy complete blocks as rich content and readable Markdown. Cut only after successful clipboard handling. Delete the range with a predictable nearby caret and leave an editable paragraph when the document becomes empty. Test clipboard failure and read-only mode.
- [ ] Expose the same actions through shortcuts and a touch-accessible menu. Show shortcuts alongside actions and announce moves. Avoid conflicts with text editing, code indentation and IME.
- [ ] Extend to nested siblings using [React Drag Handle](https://tiptap.dev/docs/editor/extensions/functionality/drag-handle-react) and evaluate its [nested option](https://github.com/ueberdosis/tiptap/blob/v3.35.2/packages/extension-drag-handle-react/src/DragHandle.tsx). Show the drop position and depth. Reject invalid parents and drops inside the moving subtree. Test indentation, outdent, cancelled drags, adjacent lists and empty source containers.

## 3. Contextual composer

### First integration with an in-memory page

- [ ] Mount a page and prompt together with separate histories. Use a deterministic fake response stream. Keep the first interaction independent of a database, embeddings or a live model.
- [ ] Add **Ask about selection** to the page selection toolbar. Capture only the selected text and its visible source label at invocation. Disable it for an empty selection. Later edits to the page must leave the captured quote unchanged.
- [ ] Show an editable, removable quote above the prompt. Preserve existing prompt text and focus the composer. Validate the user prompt separately so a quote alone cannot send. Preview the exact combined text sent over the current string transport and test multiline quotes and Markdown delimiters.
- [ ] Exercise new and existing chats, source edits, removal, rejection and retry. Clear only the accepted draft generation, including its submitted context. Preserve text or quotes added while sending.

### Suggestions, attachments and delivery

- [ ] Add app-owned `@` suggestions for documents, files and entities. Scope results by editor instance, query and current range. Cancel or ignore stale searches. Cover loading, empty, denied and failed results with keyboard navigation.
- [ ] Route Enter to IME first, then the active suggestion or panel, then submission. Shift+Enter inserts a break. Escape dismisses the innermost popup. Stop cancels only the active response. Keep typing available while streaming.
- [ ] Define versioned draft parts for text, quotes and scoped references with stable IDs and display labels. Update both chat paths, stored transcripts and replay before enabling live references. Plain-text copy uses readable labels.
- [ ] Integrate [file and session UI](./11-files-and-session-ui.md) for attachment progress, removal, cancellation and retry. Prevent sending pending uploads or ambiguous references. Recheck access and context size on the server. Treat quoted material as data.
- [ ] Correlate acknowledgements by request ID. Test replayed run starts, dropped connections after persistence, retries, Stop before acknowledgement, navigation and simultaneous editors. Ensure a retry cannot create a duplicate message or clear a newer draft.

## 4. Persistence and retrieval

### Page and save lifecycle

- [ ] Choose the first page host, authoritative store and offline recovery policy. Decide whether agent requests must survive navigation. Define fixtures for the document envelope, invalid versions, schema migrations and recovery of the original.
- [ ] Validate JSON on both load and write. Test malformed nodes, excessive nesting, unsafe attributes, unsupported extensions and stale base revisions. Expose saving, saved, failed and conflict states with retry or review.
- [ ] In the page host, use one TanStack Pacer debouncer per open document for trailing saves. Hold the latest immutable document and generation. Flush on explicit save and before switching, cancel after teardown and have an independent maximum dirty interval for continuous typing. The local Pacer `packages/pacer/src/debouncer.ts` provides `flush` and `cancel`. Debouncing does not order in-flight requests. Keep one write in flight with a pending latest generation. Never delay typing, clipboard events or selection mapping.
- [ ] Use a fake clock and delayed writes to test continuous typing, rapid page switches, teardown, offline recovery and a late acknowledgement. A stale response must never replace a newer document or reset history. Selection-only changes must never write.

### Durable addressing when required

- [ ] If durable addressing becomes necessary, test [UniqueID](https://github.com/ueberdosis/tiptap/blob/v3.35.2/packages/extension-unique-id/src/unique-id.ts) with an explicit addressable node list. Keep IDs on move, retain the original on the left of a split and the survivor on merge, mint on duplicate and paste, restore on undo/redo and backfill older documents once. Validate uniqueness server-side. An ID alone does not establish that the text is unchanged.

### Turbopuffer ingestion and retrieval (deferred)

Pause here until retrieval work resumes. The [revision reader](../apps/website/src/pages/revision.server.ts) and [chunk builder](../apps/website/src/pages/chunks.server.ts) run locally on supplied JSON. They produce Markdown and plain text with heading paths and revision-scoped positions. No service is connected. Keep the temporary scratchpad out of ingestion.

- [ ] Commit validated versioned JSON and an indexing job together. The server worker reads the acknowledged revision. Never embed drafts, streaming suggestions, selection decorations or chat context automatically. Keep credentials and permissions server-side. The editor must remain usable during an indexing outage.
- [ ] Supply the embedding model’s token counter and test its actual limits. Handle oversized single-item lists and quotes that currently exceed the budget without a safe split. Preserve source ranges and avoid publishing partial revisions.
- [ ] Choose a namespace per isolation boundary. Store a deterministic chunk ID, page ID, source revision, heading path, ordinal, content hash, model version, ACL metadata, text and embedding. Reuse unchanged embeddings by content and model within the same security boundary. Batch [Turbopuffer writes](https://turbopuffer.com/docs/write) within the [current limits](https://turbopuffer.com/docs/limits). Keep a manifest per revision, retry idempotently and discard superseded jobs. Publish a revision only after all chunks succeed. Remove obsolete chunks after replacement or deletion.
- [ ] Test retries, reordered jobs, shortened pages, revocation and deletion. Recheck current permissions and revision against the authoritative store before returning a hit or sending it to the agent. Resolve citations against that revision. Introduce persistent block IDs before promising links that survive later edits.
- [ ] Prove the full lifecycle with a fake index, then a scoped integration environment. Save a page, retrieve a permitted passage, open the exact cited revision, shorten the page, revoke access and delete it. Confirm no stale passage reaches search or agent context. Track failed jobs without logging page contents.

## 5. Agent edits

- [ ] Start with a single contiguous text selection in one paragraph. Offer Rewrite from the selection toolbar and reuse the compact composer in a held selection panel. Keep shortcuts configurable to avoid browser conflicts. On small screens use a panel that clears the native selection UI and keyboard.
- [ ] Capture page, instance, revision, request ID, selection bounds and original structured slice. Track both ends through every transaction, including appended changes, using the [link mapping](../packages/react/src/editor/link/core.ts) and [held decoration](../packages/react/src/editor/selection-popover/source.ts) as starting points. Exclude boundary insertions from the target. Invalidate on deletion, overlap, changed marks or ambiguous mapping. Never search for matching text to recover a target.
- [ ] Stream a preview outside the editable document. Keep partial output out of autosave, undo, the outline and assistive announcements per token. Announce status and completion. Escape stops generation first, then closes. Discard, failure, unmount and late chunks leave the page untouched. Retry creates a fresh request.
- [ ] Show original and proposed text. On explicit acceptance recheck editability, authorization, page, request, mapped slice and schema. Allow unrelated edits to survive. On conflict preserve the draft and require reselection or regeneration. Start with plain text and compatible marks, reject unsupported replacements. Apply once in an isolated undo group. Do not steal focus from another field.
- [ ] Test insertion before and at both edges, duplicate text, formatting-only changes, deletion, undo during generation, out-of-order replies, double acceptance, read-only transitions and navigation. Acceptance followed by Undo must restore the original slice and retain intervening typing. Expand to structured multi-block edits only after these pass.
- [ ] After the single-paragraph workflow passes, reuse it for summarize, expand, shorten and improve writing. Add insert-below and slash entry points. Require a structured preview and schema validation before accepting a multi-block replacement.

## 6. Extensions

Ship one extension per slice. Confirm which presets need it. Add commands, menu entries, schema migration fixtures, Markdown behavior or an explicit fallback, read-only rendering, accessible controls and search extraction. Verify copy, paste, Undo, RTL and a clean registry install. Keep unsupported content recoverable.

### High priority

- [ ] **Code highlighting.** Keep the editable code node and Erbium CodePanel. Load languages on demand, use plain text for unknown languages and discard stale results after code or language changes. Verify exact source copying and fence export.
- [ ] **Images.** Define approved sources, alt text and the host upload lifecycle. Cover pending, retry, cancellation, deletion during upload and lost access. Store a durable reference and render a useful missing-image state.
- [ ] **Tables.** Evaluate [TableKit](https://tiptap.dev/docs/editor/extensions/nodes/table-kit). Test cell navigation, row and column actions, rectangular copy and paste, headers, mobile overflow and reader fidelity. Specify how complex tables export and index.
- [ ] **Toggles and collapsible blocks.** Define title and child content, keyboard expand/collapse, caret recovery and nested movement. Decide whether expansion is per viewer. Preserve hidden children through saves and define their search behavior.

### Medium priority

- [ ] **Callouts.** Use design-system semantic tones and icons. Preserve nested content on unwrap and export a readable text fallback.
- [ ] **Text and background colors.** Use a limited token palette with clear-format actions and contrast checks in both themes. Define the fallback for Markdown consumers.
- [ ] **Page and block links.** Require durable addressing for block links. Resolve titles and permissions, handle moved or deleted targets and distinguish live links from copied text.

### Later candidates

- [ ] **Emoji.** Support searchable keyboard selection, native Unicode copy and composition-safe trigger handling.
- [ ] **Alignment.** Use logical start and end, define supported blocks and test mixed selections and RTL.
- [ ] **Math.** Define inline and display syntax, safe rendering, source editing and recovery from invalid expressions.
- [ ] **Comments.** Decide how anchors survive edits, deletion and reload. Define permissions and resolved-thread behavior.
- [ ] **Collaboration.** Establish a separate design for shared history, presence, offline reconciliation, permission revocation and indexing consistent revisions before choosing a provider.

## 7. Performance (deferred)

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
