# 11 — Files, review, and session UI

Use OpenCode's session UI and Pierre's rendering capabilities as references. Prefer compositions of existing blocks; applications own loading, execution, and persistence.

## 1. Changed-file review

- [ ] Compose FileTree, DiffView, and FileView with controlled file selection, rename paths, and added/deleted counts.
- [ ] Add source/diff switching and next/previous file navigation.
- [ ] Cover loading, error, no changes, no Git, and unsupported files in the composed review.

## 2. Review comments

- [ ] Use the [shared compact Tiptap composer](./26-composer.md#composer-surfaces) for new comments, replies and edits in the existing annotation slots. Keep review anchors and publication in the review host.
- [ ] Define controlled IDs, file paths, side-aware line ranges, and create/update/delete callbacks; consider resolve/reopen.
- [ ] Support gutter and selected-line comments, drafts, cancellation, and focus restoration without intercepting editor keys.

## 3. Multi-file review

- [ ] Add collapsible file sections, expand/collapse controls, and controlled reviewed state.
- [ ] Evaluate Pierre MultiFileDiff, Virtualizer, shared workers, and SSR preloading against the installed version.
- [ ] Verify large reviews, wrapping, context expansion, and stable selection/comment anchors.
- [ ] Evaluate conflict rendering when a consumer needs it.

## 4. Code work in the chat

What an agent that reads, edits and runs code needs, after sections 1–3 of the [agent plan](./28-agent-experience.md). References are OpenCode (`/Volumes/AlirezaDev/Codes/Chat/opencode`) and t3code (`/Volumes/AlirezaDev/Codes/Chat/t3code`). The application runs tools and owns the workspace; Erbium presents. Do them in this order. The website's in-memory workspace and scripted model are enough to prove K1–K4.

- [ ] **K1. Tool rows per kind.** Read, search and list calls group into one "gathering context" row with counts; edit shows the file and +/− counts; shell shows the command. Unknown tools keep a generic row. Builds on [20](./20-chat-experience.md#3-message-parts-and-turns) and `trace`. Done when paths show relative to the project on macOS and Windows.
- [ ] **K2. Command output.** The `TraceOutput` pane from [20](./20-chat-experience.md#primitives-to-build), on the follow core lifted from the message scroller: ANSI colours, follows its end until scrolled, keeps the start and end of long output and says what was cut, shows exit status, and copies as plain text. Nothing printed reads as empty, not as loading. See OpenCode `session-ui/src/tools/{ansi,shell-output}.ts`.
- [ ] **K3. Edits as diffs.** Show each edit in the transcript with `DiffView`, rendering partial content while it streams, and group one run's changes to a file. Heavy diffs mount when opened.
- [ ] **K4. Approvals.** Allow once, allow always, deny with a reason; inline in the log. The request names the command or files. Keys typed just before it appears cannot answer it, a second request waits its turn, and a decision that cannot be delivered says so. TanStack AI has `approval-requested`. See t3code `composerTypingGuard.ts`, `TimelinePendingApprovalRow.tsx`, `docs/user/permission-modes.md`.
- [ ] **K5. Permission mode** picker in the composer (ask, accept edits, plan, full access). The host enforces it; changing it never answers a pending request.
- [ ] **K6. Changed files and review.** A summary after a turn that opens the review in sections 1–3 above; sources are this turn and all uncommitted changes.
- [ ] **K7. Code into the composer.** `@` files with `file:line` ranges, a selection in a file, diff or reply quoted as a chip, and line comments collected across files into one message ([26 contexts](./26-composer.md#attachments-and-context)). A mentioned file that no longer exists is shown, never dropped.
- [ ] **K8. Checkpoints.** "Edit from here" rewinds the conversation, with a separate choice to restore files. Say what cannot be undone. After [28 C3](./28-agent-experience.md#3-act-on-messages); needs host checkpoints.
- [ ] **K9. Plan card.** Collapse, copy, download, then run or revise.
- [ ] **K10. Terminal.** Decide first whether the product needs an interactive one or K2 is enough. It brings reconnect, scrollback limits, focus traps and keybinding conflicts.

## 5. Chat session

Scrolling, tool output, message parts, the composer, docks, and the session showcase are tracked in [20](./20-chat-experience.md).

## Design and validation

Keep APIs minimal and reuse shared surfaces, input styles, and sidebar sizing. Validate keyboard access, RTL, light/dark, text zoom, touch sizing, and large content. Keep Pierre virtualization measurements aligned with rendered rows.

Include documentation and useful stories, and regenerate affected registries (`vp run registry`).

## References

- OpenCode checkout: `/Volumes/AlirezaDev/Codes/Chat/opencode`. Review `packages/session-ui/src/components/session-review.tsx`, `line-comment-annotations.tsx`, `message-part.tsx`, and `v2/components/session-review-v2.tsx`.
- Pierre checkout: `/Volumes/AlirezaDev/Codes/Chat/pierre`. Review `packages/diffs/src/react` and `packages/trees/src`.

OpenCode supplies session workflow examples; Pierre supplies file/diff/tree rendering. Comments, review progress, tool state, and message composition remain application or Erbium concerns. Check dependency versions and licenses before adopting more capabilities.
