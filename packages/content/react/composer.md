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
- `createComposerQueue()` and `useComposerQueue(queue, { ready, send })` hold [follow-ups](#follow-ups) written while a reply runs.
- `createComposerStash()` and `useComposerStash(stash)` [set a draft aside](#stash).
- `useComposerRequest(requests)` shows [approvals and questions](#requests) in place of the prompt.
- `useComposerKeys(handler)` handles [keys pressed in the draft](#keys).
- `useComposerScopeKey()` identifies the draft for scoped searches.
- `useComposerSubmission()` reports idle, submitting, rejected or uncertain.
- `createComposerDelivery()` provides the receipt lifecycle outside React. `canSubmit(state)` checks the delivery lock alone.

## Messages and delivery

`onSubmit(message, { intent })` receives a captured `ComposerMessage` with `document`, `markdown`, `text`, `scopeKey`, `revision`, `data`, ordered `parts`, deduplicated `references` and `attachments` containing upload results. Use the reference keys in `parts` to disambiguate equal labels. Authorize resources in the host before delivery. A successful return accepts the message. Throw or reject only when it is safe to retry.

For transports with uncertain outcomes, supply `delivery` instead of `onSubmit`.

```tsx
<Composer.Root
  scopeKey={threadId}
  label="Prompt"
  intent="queue"
  delivery={{
    submit: async ({ snapshot, operationId, intent, signal }) => {
      await enqueue(snapshot, { operationId, intent, signal });
      return { kind: "accepted", operationId };
    },
  }}
>
  <Composer.Input />
  <Composer.Submit>Queue</Composer.Submit>
</Composer.Root>
```

Return `rejected` with a reason when retrying is safe. A thrown error, mismatched operation ID or explicit `uncertain` receipt locks resubmission. Look up the original operation and pass the confirmed receipt to `reconcile`.

## Follow-ups

A queue holds prompts written while the host is busy and sends them one at a time, in order.

```tsx
const queue = createComposerQueue<ComposerMessage<unknown>>();

const { items, paused } = useComposerQueue(queue, {
  ready: !busy && connected,
  send: async (message, id) => {
    await sendPrompt(message, { id });
  },
});
```

Call `queue.add(message)` from `onSubmit` while a reply runs. Resolve `send` once the host has taken the prompt, and reject it when it is safe to retry. A prompt leaves the queue only when `send` resolves. A failed one keeps its `reason` and holds the ones behind it until `retry(id)` or `take(id)`.

- Keep one queue per chat, outside the component. It then survives a visit to another chat, and a prompt can never go to the wrong one.
- Stopping a reply makes the host ready, so call `queue.pause()` with it. `queue.resume()` continues. A pause ends when the queue empties.
- `queue.move(id, index)` reorders. A prompt that is being sent cannot be moved or taken.
- To edit one, call `load(draft, uploads)` from `useComposerActions()`, then `queue.take(id)` if it returned `true`. It returns `false` over unsent text. `uploads` gives back the `{ id, file, result }` of each attached file, so nothing uploads twice.

### Steering

Where the reply can take a message while it runs, `queue.steer(id, send)` gives it one ahead of the prompts that wait.

```tsx
onSubmit={(message, { intent }) => {
  const id = queue.add(message);

  if (intent === "steer") {
    void queue.steer(id, sendToRunningReply);
  }
}}
```

`submit({ intent: "steer" })` sends the draft with that intent, such as from a shortcut. Resolve `send` with `true` once the reply has taken the prompt in, usually before its next model call. Resolve with `false` when the reply ended first: the prompt then waits at the front for its own turn, so it is neither lost nor sent twice. Until then its status is `steering`, and it cannot be moved or taken.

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

## Keys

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

`composerContentParts(message)` turns a message into TanStack AI content parts: the Markdown as a text part, then a part for each upload whose result is a content source, keyed by the upload's id. Use `fileContentSource` as the upload handler to inline files, or pass `source` to map other results and host references. For custom previews, `useComposerResolver(resolve)` resolves attachments and delegates other scopes to your lookup. Use `referenceView` for custom editor node views.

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
