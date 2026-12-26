---
title: "Composer"
description: "Submit a scoped Tiptap draft and preserve changes made while the host accepts it."
---

Use the [styled Composer](/docs/blocks/composer) for a prompt with an input group, toolbar and send button.

**Import:** `@erbium-ui/react/composer`

## Anatomy

```tsx
import { Composer } from "@erbium-ui/react/composer";

<Composer.Root
  label="Prompt"
  scopeKey={threadId}
  attachments={{ upload, target: "page" }}
  onSubmit={async (message) => {
    await enqueue(message);
  }}
>
  <Composer.Input />
  <Composer.Attach>Attach files</Composer.Attach>
  <Composer.Submit>Send</Composer.Submit>
</Composer.Root>;
```

## API

Supply a unique `scopeKey` per active draft. Changing it destroys the editor and aborts its pending request. Use `defaultValue` for initial content and `onDocumentChange` to capture immutable ProseMirror documents. Keep host `data` immutable and stable across renders. An accepted send resets history and calls `onClear` only if both the revision and the data are unchanged. The surrounding controls stay mounted, and a draft that had the focus keeps it.

Set `submitOn` to `"enter"` or `"mod-enter"`. It can change at any time, such as from a setting, without resetting the draft. Shift+Enter inserts a break. Where touch is the only pointer, as on a phone, the return key inserts a line and the send button sends. Open suggestions handle Enter and Tab first. Set `readOnly` to prevent edits, or `blocked` to prevent sending while allowing edits. Set `allowAttachmentsOnly` when the host accepts files without text. Pass `onEmpty` to run form validation when the user tries to send an empty draft.

Pass `history` with the drafts sent before, oldest first, such as `createComposerDraft(message.document)` for each prompt of the chat. Without it, the composer recalls what was sent since it mounted; pass `[]` to turn that off. Up in an empty draft recalls the latest and then earlier ones, and Down returns to the empty draft. Each is its own Undo step. Editing a recalled prompt makes it the draft, and the arrow keys move the caret again. Text the reader has not sent is never replaced.

- `useComposerAvailability()` returns `ready`, `empty`, `readonly`, `blocked`, `uploading`, `upload-failed`, `missing-attachment`, `submitting` or `uncertain`. Use `useComposerCanSubmit()` for a boolean.
- `useComposerActions()` exposes `focus`, `insertText`, `insertReference`, `quote`, `load`, `exchange`, `submit`, `snapshot` and `reconcile`. `quote(text)` adds the text as a blockquote at the end of the draft, with the caret on a new line below it, such as for a selection from a message. Read a snapshot for a preview once uploads are ready. An unavailable attachment or invalid reference prevents capture.
- `useComposerTypingFocus(enabled)` focuses the draft when the user starts typing anywhere on the page. Fields, buttons, menus, dialogs and handled shortcuts keep their keys. With several composers, the last one used takes it. Pass `false` where the user turned single-character shortcuts off.
- `useComposerSession({ chat, send, queue, steer })` [connects the composer to an OpenCode session](#session), and `useComposerAction()` reads what the submit button does.
- `createComposerQueue()` holds [follow-ups](#follow-ups) written while a reply runs.
- `createComposerStash()` and `useComposerStash(stash)` [set a draft aside](#stash).
- `useComposerRequest(requests)` shows [approvals and questions](#requests) in place of the prompt.
- `useComposerTools(fileShortcut)` returns `disabled`, the menu hint `fileChord` and the available `attach`, `commands` and `context` actions. Each unavailable action is `null`. Mount it once under the root. The file shortcut defaults to Mod+U and accepts `null` to disable it. The suggestion actions insert the trigger at the caret and focus the editor.
- `useComposerKeys(handler)` handles [keys pressed in the draft](#keys).
- `useComposerScopeKey()` identifies the draft for scoped searches.
- `useComposerSubmission()` reports idle, submitting, rejected or uncertain.
- `createComposerDelivery()` provides the receipt lifecycle outside React. `canSubmit(state)` checks the delivery lock alone.

## Session

In a chat, one button sends, queues, stops and resumes. A session decides which, from what the OpenCode session is doing. Call `useComposerSession` beside your OpenCode client and pass the result to the root.

```tsx
const session = useComposerSession({
  chat: { connection, forms, isHydrating, permissions, status, stop },
  queue,
  send: async (message, { id, signal, delivery }) => {
    await sessions.prompt({
      sessionID,
      id,
      delivery,
      ...composerPrompt(message),
    });
  },
  steer: async (message, { id }) =>
    await sessions
      .prompt({
        sessionID,
        id,
        delivery: "steer",
        ...composerPrompt(message),
      })
      .then(() => true),
});

<Composer.Root scopeKey={threadId} label="Prompt" session={session}>
  <Composer.Input />
  <Composer.Stop>Stop</Composer.Stop>
  <SubmitButton />
</Composer.Root>;
```

`chat` is OpenCode's session view: `{ status, permissions, forms, connection, isHydrating, stop }`. Only `status` is required; pass it straight from OpenCode's `session.status` event, pending `Permission.Request`s, pending `Form.Info`s, and `stop` as `sessions.interrupt`.

### What the chat is doing

`session.phase` names it. Nothing sets the phase: it is read from the chat on each render.

| Phase | What happened | Read from |
| --- | --- | --- |
| `loading` | The transcript is on its way | `isHydrating` |
| `idle` | Nothing runs: the session is new, or its turn finished, failed or was interrupted | `status` is `idle` |
| `busy` | The session is working, or waiting to retry a failed step | `status` is `busy` or `retry` |
| `asking` | The session waits for a permission reply or a form answer | `permissions` or `forms` is non-empty |

A turn usually goes `idle` → `busy` → `idle`. While a permission or a form is pending the phase is `asking`; answering it returns to the session's status.

### What the button does

The action follows from the phase, the queue and the draft. It is never stored, so it cannot disagree with them.

| Phase                     | Empty draft      | Written draft    |
| ------------------------- | ---------------- | ---------------- |
| `loading`                 | `send`, disabled | `send`, disabled |
| `idle`                    | `send`, disabled | `send`           |
| `idle`, with a held queue | `resume`         | `send`           |
| `busy`                    | `stop`           | `queue`          |
| `asking`                  | `send`, disabled | `queue`          |

- **`send`** starts a turn. The draft stays in the box until the host has taken it, and the button is Stop meanwhile.
- **`queue`** adds the draft to the [queue](#follow-ups). It goes out by itself once the session is idle again. Prompts that are about to go out keep their place: a draft sent just then is queued behind them.
- **`stop`** interrupts the turn (`sessions.interrupt`) and holds the queue, as stopping is not a request for the next prompt.
- **`resume`** lets the held queue go on, and tries a failed prompt again.

Only the button and Escape stop a reply, and only the button resumes: Enter never does either. The second click of a double click on Send does not stop the reply it started.

What the chat cannot do is never offered. Without a `queue`, the button stays `stop` during a reply and the draft waits in the box. Without `chat.stop`, there is no Stop.

### Why it is disabled

A draft that has to wait keeps its action, and `reason` says for what.

| Reason | What it waits for |
| --- | --- |
| `empty` | Something to send |
| `loading` | The transcript |
| `replying` | The reply, in a chat without a queue |
| `submitting` | The host's answer to the last send |
| `uploading`, `upload-failed`, `missing-attachment` | A file: its upload, a retry, or its removal |
| `uncertain` | [Confirmation](#messages-and-delivery) that the last send arrived |
| `blocked`, `readonly` | The root's prop of that name |

### Sending

`send(message, { id, signal, delivery })` starts a turn with OpenCode's `queue` delivery (or the `steer` delivery you choose in `steer`). It is called for a draft and for each queued prompt when its turn comes.

- Resolve once the host has the prompt, such as when `sessions.prompt` admits it. A reply that starts to stream says so too.
- Reject when it is safe to try again. The prompt stays in the box with the reason, or in the queue as failed.
- `signal` is aborted when the user stops before the host has the prompt. If `send` then rejects, the prompt returns to the box or the queue without an error. If it resolves, the prompt counts as sent.
- `id` stays the same for each attempt at a queued prompt, so the server can recognise a repeat.

A failed step is not a failed send. OpenCode ends the execution and leaves the assistant message's `error` for the transcript; the next prompt can go out, and Retry in the transcript can send it again.

### Questions and approvals

OpenCode sends permission requests (`Permission.Request`, replied with `once`, `always` or `reject`) and forms (`Form.Info`, replied with an answer record) as separate pending records, carried in `chat.permissions` and `chat.forms`. Show one in place of the input with [`useComposerRequest`](#requests), an [Approval](/docs/blocks/approval) for a permission and a [Questionnaire](/docs/components/questionnaire) for a form. While they are open the phase is `asking` and a written draft is queued instead of interrupting the waiting turn. Reply through the OpenCode client (`permissions.reply`, `forms.reply` or `forms.cancel`); the pending record clears when its event arrives.

### A button of your own

`Composer.Submit` runs the action and sets `data-action`. Label it with `useComposerAction()`, which returns `{ action, reason, disabled, phase, run }`.

```tsx
const labels = {
  send: "Send",
  queue: "Queue",
  stop: "Stop",
  resume: "Resume",
};

const SubmitButton = () => {
  const { action } = useComposerAction();

  return <Composer.Submit>{labels[action]}</Composer.Submit>;
};
```

`Composer.Stop` renders only while a reply runs and the submit button is not Stop itself, so a written draft never puts Stop out of reach. Pass `keepMounted` to animate it: while hidden it is inert and has `data-hidden`. `useComposerRootSession()` gives parts inside the root its session. `decideComposerAction(session, availability)` and `composerPhase(chat)` are the same rules without React.

To do something before a prompt leaves, such as validating it, pass `delivery` as well and hand over to `session.submit(message, { intent, operationId })`, which returns the receipt.

## Messages and delivery

`onSubmit(message, { intent })` receives a captured `ComposerMessage` with `document`, `markdown`, `text`, `scopeKey`, `revision`, `data`, ordered `parts`, deduplicated `references` and `attachments` containing upload results. Use the reference keys in `parts` to disambiguate equal labels. Authorize resources in the host before delivery. A successful return accepts the message. Throw or reject only when it is safe to retry. A composer with a [session](#session) needs no `onSubmit`.

For transports with uncertain outcomes, supply `delivery` instead of `onSubmit`.

```tsx
<Composer.Root
  scopeKey={threadId}
  label="Prompt"
  intent="save"
  delivery={{
    submit: async ({ snapshot, operationId, intent, signal }) => {
      await save(snapshot, { operationId, intent, signal });
      return { kind: "accepted", operationId };
    },
  }}
>
  <Composer.Input />
  <Composer.Submit>Save</Composer.Submit>
</Composer.Root>
```

Return `rejected` with a reason when retrying is safe, or `canceled` when the user took the draft back before the host had it. A thrown error, mismatched operation ID or explicit `uncertain` receipt locks resubmission. Look up the original operation and pass the confirmed receipt to `reconcile`.

## Follow-ups

A queue holds prompts written while a reply runs. The [session](#session) adds to it and sends them one at a time, in order.

```tsx
const queue = createComposerQueue<ComposerMessage<unknown>>();
```

- Keep one queue per chat, outside the component. It then survives a visit to another chat, and a prompt can never go to the wrong one.
- Pass `holdQueue` to the session to keep prompts from going out by themselves, such as while offline.
- A prompt leaves the queue once the host has taken it. A failed one keeps its `reason` and holds the ones behind it until `retry(id)` or `take(id)`.
- `queue.pause()` holds the queue and `queue.resume()` continues. A pause ends when the queue empties.
- `queue.move(id, index)` reorders. A prompt that is being sent cannot be moved or taken.
- To edit one, call `load(draft, uploads)` from `useComposerActions()`, then `queue.take(id)` if it returned `true`. It returns `false` over unsent text. `uploads` gives back the `{ id, file, result }` of each attached file, so nothing uploads twice.

For custom queue controls, call `useComposerQueueActions({ stash, readUploads, onEdit, shortcuts })` inside the root. It follows the session’s queue unless you pass a `queue`. Keep it mounted even with no `items` so Arrow Up and Mod+Enter work. Check `canEdit(item)` and `editable` before calling `edit(item)`. Pass each row’s key events to `onItemKeyDown(item.id, event)` for reordering and removal. The hook also exposes `move`, `remove`, `retry`, `resume` and `now`.

OpenCode's inbox has its own `queue` and `steer` deliveries. The session sends only when the chat is idle, so its local queue waits behind the running turn and no prompt is lost.

Without a chat client, `useComposerQueue(queue, { ready, send })` sends the next prompt whenever `ready` is true.

### Steering

A prompt can also go ahead of the queue. `submit({ intent: "steer" })` does it with the draft and `session.sendNow(id)` with a queued prompt. `session.now` says what that does:

- `steer`: the running reply takes the prompt in. Pass `steer(message, { id })` to the session for this. Resolve `true` once the reply has taken it, usually before its next model call, or `false` when it ended first. The prompt then waits at the front for its own turn, so it is neither lost nor sent twice.
- `interrupt`: without `steer`, the reply is stopped and the prompt goes out next.
- `null`: no reply runs.

While a prompt is `steering`, it cannot be moved or taken.

## Stash

A stash holds one draft, set aside to write something else first.

```tsx
const stash = createComposerStash({ read, write });

const { stashed, toggle } = useComposerStash(stash);
```

- `toggle()` empties the composer into the stash, or brings back what is there. With both, they change places. It returns `false` and changes nothing when there is neither, or when the draft is being sent or has a file still uploading.
- `stashed` is the `{ draft, uploads }` set aside, or `null`.
- The draft comes back by itself once the next one is sent. Call the hook once per composer.
- Keep one stash per chat, outside the component. `read` runs once in the browser, and `write` receives `{ draft, uploads }` or `null` after a change. Store `draft`, and give back an empty `uploads`: a file whose upload is gone reads as its name.

Both moves are one `exchange(next)` from `useComposerActions()`: it takes the draft out, puts `next` or nothing in, and returns `{ held }`, the draft it took out or `null`. It returns `null` and changes nothing when the draft cannot be taken out. A draft put in this way, or with `load`, starts its own Undo history, so Undo never brings back text that is held elsewhere.

## Requests

An agent can ask for something while the user writes. `useComposerRequest(requests)` returns the request to show in place of the input, or `null`.

```tsx
const Prompt = ({ requests }) => {
  const request = useComposerRequest(requests);

  return request ? (
    <Answer key={request.id} request={request} />
  ) : (
    <Composer.Input />
  );
};
```

- A request waits until no key was pressed on the page for 1500 milliseconds, so one meant for the draft never answers it. Change that with `idle`.
- They come one at a time. A new one never replaces the one on screen, and the next follows an answer at once.
- The draft, its files and its history stay in the root. The input gets the focus back after the last answer.

The styled [`Composer.Requests`](/docs/blocks/composer#requests) does this inside the frame and animates the change.

## Keys

`useComposerShortcut(shortcut, run)` matches a chord, a list of chords, or platform choices such as `{ mac: "Control+S", other: "Alt+S" }`. Return `true` from `run` to consume the key. `composerShortcutChord(shortcut)` returns the first matching platform chord for a menu hint. Pass a shortcut as the second argument to `useComposerStash(stash, shortcut)` to bind the stash toggle.

`useComposerKeys((event) => boolean)` handles a key pressed in the draft; return `true` to keep it from the text and the browser. An open menu, the submit key and an inline completion come first, then the handlers in the order they mounted, then recall and the caret. Keys of an input method never reach it.

```tsx
useComposerKeys((event) => {
  if (event.key !== "ArrowUp" || !draftIsEmpty) {
    return false;
  }

  return editLastQueued();
});
```

## Files and references

Pass `attachments={{ upload, accept, maxFiles, maxSize, target }}` to own one [attachment manager](/docs/react/attachment-manager) per scope. The [dropzone](/docs/react/dropzone) rules apply to each batch. Alternatively pass `attachments={{ manager }}` with a dedicated manager whose scope matches the draft. The document determines membership. Acceptance clears the manager for an unchanged draft. The host owns cleanup on unmount for an external manager.

Pass `attachments={{ largePaste: { minLength: 2000 } }}` to attach a long paste as a text file instead of filling the draft with it. `fileName(index)` names each one. The file must pass `accept`; otherwise the text is pasted as usual. A plain paste (Mod+Shift+V) and a paste into code always insert the text. `useComposerAttachments().pasted` is the last such file while it is in the draft, and its `insertText()` puts the text there instead.

`useComposerAttachments()` exposes `attachments`, `uploads`, `attach`, `remove`, `openPicker`, `addFiles`, `retry`, `disabled` and structured `rejected` entries. `attachments` is every distinct reference in the draft, in reading order: each file is a chip in the text, and `attach` inserts one at the caret. Removing one and its mentions takes one Undo step. Without `attachments` on the root there are no uploads: `uploads` is `null` and the file actions do nothing.

Pass the host's references, such as images earlier in the chat, as `context`. They are offered in `@` suggestions, and the draft may mention them; a host reference is sent with `result: null`. Pass `attached` for references that belong to the draft only while the host shows them, such as the image open in a lightbox. Their chips lead the draft and follow the list: one replaced in the list is swapped in place. They go with a send, but stay out of Undo and stored drafts, and alone they do not make a draft sendable. Deleting one keeps it out until the host passes a different list.

`composerPrompt(message)` turns a message into OpenCode's prompt input: `{ text, files }`, with the Markdown as `text` and one `files` entry per upload whose result is a URI string, a `{ uri }` file entry, or inline bytes. Use `fileDataUri` as the `upload` handler to inline a file as a `data:` URI, or pass `source` to map other results and host references to `{ uri, description?, source?, mention? }` entries. For custom previews, `useComposerResolver(resolve)` resolves attachments and delegates other scopes to your lookup. Use `referenceView` for custom editor node views.

## Plugins

Register `plugins` on the root. Give each plugin a unique ID. One plugin may own inline completion. Configure Tiptap `extensions` at mount. Each plugin can supply local or asynchronous `commands` and `mentions`. Pass `useComposerSuggestions()` to an editor suggestion menu beside the input. The styled `Composer.Input` mounts one itself.

```tsx
const plugins = [
  {
    id: "project",
    label: "Files",
    mentions: {
      load: ({ query, scopeKey, signal }) =>
        searchFiles(scopeKey, query, signal),
    },
  },
  {
    id: "commands",
    label: "Commands",
    commands: {
      items: [{ id: "plan", label: "Plan", text: "Make a plan for " }],
    },
  },
];
```

Search results keep registration order. Each provider has its own item ID namespace. When one provider fails, matches from the others stay available. Authorize referenced resources again in the host before delivery.
