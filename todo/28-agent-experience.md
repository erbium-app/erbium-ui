# 28 — Agent experience: delivery order

Written 2026-12-17 from a comparison of the website chat with Open WebUI (`1a60bc562`), Elavie (`8c6101488`), OpenCode (`1bd6c99484`) and t3code (`109a18efef`). All were read from source, docs and commit history; none was run.

**Start here.** This file orders the work that makes the chat dependable to use every day. Designs and contracts stay in [20](./20-chat-experience.md) (transcript) and [26](./26-composer.md) (composer). Take tasks from the top; a task is done when every "Done when" line holds, has tests, and its box is removed.

## Before a task

- Follow `AGENTS.md`: verify with tests and checks, do not start a dev server or browser. List what the owner has to check by eye.
- For a new component or public API, report the research and agree the parts and API before writing code. Check what Base UI, TanStack AI (`/Volumes/AlirezaDev/Codes/agents/ai`) and the existing Erbium parts already do.
- Reusable behaviour goes in `packages/react`, presentation in `packages/ui`; the website supplies storage, transport and copy.
- Run `git status` first. Composer and field resizing was being changed in another session on 2026-12-17.

## Where the website stands

Has: send, Stop, streamed reply with thinking and tool steps, rejoin after reload, streamed titles, outline, jump to latest, `/` commands, Tab completion, text attachments, one composer shared by new and existing chats ([`chat-surface.tsx`](../apps/website/src/components/chat-surface.tsx)).

## Reference behaviour

Take behaviour from these, not code: Elavie's implementations were tangled, and Open WebUI's live in a few very large Svelte files.

| Behaviour | Elavie (`/Volumes/AlirezaDev/Codes/Fullstack/elavie`) | Open WebUI (`/Volumes/AlirezaDev/Codes/Sveltekit/open-webui/src/lib/components`) |
| --- | --- | --- |
| Drafts: debounced save, flush on `pagehide` and hidden tab, cancel on send | `apps/generate/web/src/features/sessions/session-composer.tsx` | `chat/Chat.svelte` `restoreChatInput` |
| Prompt recall | `.../sessions/persistence/composer-history.ts`, `packages/ui/composer/src/hooks/use-composer-history.ts` | — |
| Stash and restore a draft | `packages/ui/composer/src/persistence/stash-controller.ts` | — |
| Type anywhere to focus the composer | `packages/ui/composer/src/components/focus-on-typing.tsx` | — |
| First send that survives a reload | `.../sessions/pending-session.ts` | — |
| Queue, steer, edit in place | `packages/ui/composer/src/steering`, `components/steering-queue.tsx` | `chat/MessageInput/QueuedMessageItem.svelte` |
| Message actions and branches | `.../sessions/message-actions.tsx`, `session-branch-navigator.tsx` | `chat/Messages/ResponseMessage.svelte` |
| Keys, paste, touch Enter | `packages/ui/composer/src/hooks/use-composer-hotkeys.ts` | `chat/MessageInput.svelte` |

OpenCode (`/Volumes/AlirezaDev/Codes/Chat/opencode`, `packages/app/src/composer`) and t3code (`/Volumes/AlirezaDev/Codes/Chat/t3code`, `apps/web/src`, `docs/user`) are the references for the [edge cases](#edge-cases) and [code work](#8-code-work). Their fix history (`git log --grep '^fix'`) is the best list of what breaks.

## 1. Never lose what was typed

- [ ] **A1. Drafts survive switching and reload.** Today `ChatSurface` is keyed by chat, so the composer remounts and unsent text is gone. Add opt-in draft capture and restore to the composer (contract in [26 persistence](./26-composer.md#persistence-and-navigation)); the website stores per chat, with one key for the new chat.
  - Done when: text survives chat → other chat → back, new chat → old chat → new chat, and a reload; a send that is accepted removes the draft and no late timer brings it back; a rejected send keeps it; storage that throws or is full changes nothing else; nothing reads storage while rendering on the server.
  - Decide: what to restore for attachments. The website reads text files locally, so it can store their text; a lost file must be shown, never dropped silently.
- [ ] **A2. A first send survives a reload.** Reloading between Send and the run starting must leave either the chat or the draft. Done when a test covers both sides of that gap without sending twice.

## 2. Show state while things load

- [ ] **B1. Transcript loading state.** Opening a chat renders an empty transcript until `useChat` hydrates. Show a [Skeleton](./16-async-states.md) with the real turn layout, and an error with retry when the load fails.
  - Done when: an existing chat shows the skeleton, then the turns in place with no jump; a new chat never shows it; switching back to an already loaded chat shows it at once (cache it, as `chat-preview.tsx` does, or keep the client).
  - The composer stays usable to type while loading; Send waits.
- [ ] **B2. Unknown or failed chat.** Cover a missing chat, a server that restarted mid-run and a dropped connection, each with a message and a way forward.

## 3. Act on messages

- [ ] **C1. Message actions.** Copy and Retry under a finished reply, Copy under a prompt. Build `MessageActions` from [20](./20-chat-experience.md#primitives-to-build) on `CopyButton`; Retry calls `useChat`'s `reload`.
  - Done when: actions are absent while the reply streams, reachable by keyboard and on touch, and copying a reply gives its Markdown without thinking or tool output.
- [ ] **C2. Failed and stopped replies.** A failed reply offers Retry; a stopped one says so and offers it too. Done when the failed run is replaced, not duplicated, both on screen and after a reload.
- [ ] **C3. Edit a sent prompt**, then branches ("2 / 3") and fork. First confirm that `withPersistence` can truncate or branch a stored thread; write down the answer before building. Edit reuses the composer and keeps the unsent draft.

## 4. Keyboard and touch

- [ ] **D1. Return key on touch devices** inserts a line; the send button sends. Done when a coarse pointer gets the newline, a hardware keyboard keeps Enter to send, and IME confirmation never sends ([26 E2](./26-composer.md#e2-give-keys-one-owner)).
- [ ] **D2. Autofocus only where it does not open a keyboard.** `autoFocus={draft}` also fires on phones.
- [ ] **D3. Type anywhere to focus the composer.** Printable keys with no modifier, when no field, button or dialog owns them. With several composers, the last one used wins. Include it in the single-character shortcut switch in [12](./12-keyboard-shortcuts.md).
- [ ] **D4. Escape and Up.** Escape closes the menu first, then stops the reply on a fresh press. Up in an empty composer recalls earlier prompts ([26 keyboard contract](./26-composer.md#keyboard-contract)).

## 5. Keep working while the agent does

- [ ] **E1. Queue follow-ups.** Use `useChat`'s `queue` and `cancelQueued` (`docs/chat/queueing.md` in the TanStack AI checkout). `ChatSurface.send` waits for the next `RUN_STARTED`, which would acknowledge the wrong message once sends queue; correlate by id first.
  - Done when: Send stays available while streaming, queued prompts are listed above the composer and can be edited, removed or sent now; Stop does not drain the queue; a failed item stays with Retry; switching chats never sends into the wrong one ([26 queue](./26-composer.md#queue-and-history)).
- [ ] **E2. Know when a background chat finishes.** Mark a chat in the sidebar while it runs and when it has an unread reply. Lead each row with a [Matrix](../packages/content/components/matrix/index.md), at rest when idle, as in its sidebar example; the chats API has to report live runs first. Safari does not composite animations on SVG children, so check a long list there. Done when the mark clears on open and survives a reload.

## 6. Start and continue faster

- [ ] **F1. Starter prompts** under the new-chat heading, filtering as the reader types. A click fills the draft and never sends.
- [ ] **F2. Large pastes become a text attachment**, with a visible way to paste as text instead. Threshold set by the host.
- [ ] **F3. Long chats** render the latest turns and load earlier ones on scroll. Depends on the [scroller fixes](./20-chat-experience.md#1-scroller); `useChat` hydration accepts `limit` and `before`.
- [ ] **F4. Stash a draft** and restore it later. After A1.

## 7. Needs a real model

The website's model is scripted. Do these once it can be swapped for a provider: follow-up suggestions (generate them beside the reply, as titles are), a model picker, a context meter and dictation. Contracts are in [26](./26-composer.md#controls-content-and-presentation).

## 8. Code work

The agent will read, edit and run code. Tasks and their order are in [11](./11-files-and-session-ui.md#4-code-work-in-the-chat). Start them after sections 1–3, since approvals and long tool output build on the same transcript and composer.

## Edge cases

Each was a shipped bug somewhere. Add the line's test with the task it belongs to; a line marked "covered" only needs to stay covered.

### Sending

- [ ] A retry after a lost acknowledgement reuses the message ID only when the payload is identical, so an edited retry is not silently dropped by the server (OpenCode `composer/retry.ts`). (C2, E1)
- [ ] A prompt shows in the transcript at once and reconciles by ID, even if the confirming event never arrives. (B2)
- [ ] A send that fails after the composer cleared puts the draft back without overwriting what was typed since. (A1)
- [ ] Stop pressed while a send is still waiting cancels it, and a late result is ignored. (E1)
- [ ] A new chat whose creation fails or times out leaves no empty chat in the sidebar. (A2)

### Keys and focus

- [ ] Keys owned by an IME (`isComposing`, or `keyCode` 229) never send, accept a suggestion or recall history. Covered for Enter in the preset; check the rest. (D1, D4)
- [ ] A Mod+Enter aimed at the composer does nothing to a question or approval that arrives in the same moment, and the reverse. (E1, code approvals)
- [ ] Recall starts only with the caret at the start or end, and returns the unsent draft afterwards. (D4)
- [ ] Switching chats focuses the composer without stealing focus from a terminal or an open dialog, and keeps each draft's Undo history. (D2, D3)

### Paste and files

- [x] Rich text that also carries a rendered image pastes as text (covered by the Markdown clipboard).
- [ ] A pasted image keeps its bytes, so a deleted temporary file cannot break the send. (A1)
- [ ] The same clipboard image pasted twice attaches once; two large pastes get distinct names. (F2)
- [ ] A rejected or broken file does not take an attachment slot. (A1)

### Scrolling

- [ ] On send, a reader near the end is brought to the new prompt; one reading earlier history stays put. (F3, [20 scroller](./20-chat-experience.md#1-scroller))
- [ ] Older history loading moves nothing on screen, and a reread of the transcript keeps the history already loaded. (F3)
- [ ] Focusing a row, opening a disclosure or resizing never jumps the view, and tool groups keep their height after a window resize. (C1)

### Agent state

- [ ] A second permission request does not replace the one on screen. (code approvals)
- [ ] Retry, failure and interrupt all end the live state; no spinner outlives its run. (C2)
- [ ] A stopped reply says it was stopped, with its footer after that line. (C2)
- [ ] Pending approvals and questions are fetched again after a reconnect. (B2)
- [ ] A typed answer is sent instead of a hovered option, and survives picking another. (E1)

### Accessibility and load

- [ ] Rows of a working turn stay in the accessibility tree; only meaningful status changes are announced. (C1)
- [ ] Transcript rows and the timeline stay out of the Tab order; their controls do not. (C1)
- [ ] Long output and large groups open without freezing the page. (code output)

## Not planned

Tool and skill marketplaces, voice calls, prompt variables, sharing and ratings from Open WebUI. From OpenCode and t3code: provider management, worktree setup, pull request and issue views, subagent trees, remote pairing and automations.

## Acceptance

Type in a new chat, open an old one, come back, reload: the text is there. Send, queue two follow-ups, switch chats, return: each went once, to the right chat. Stop, retry, copy the reply. Repeat with the keyboard only, on a phone, in RTL and with reduced motion.
