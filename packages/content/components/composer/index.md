---
title: "Composer"
description: "A Tiptap prompt with completion, commands, uploads and delivery feedback."
---

Use Composer for a prompt or a short discussion reply. The [headless Composer](/docs/react/composer) owns the editor and tracks whether the host accepted the draft.

**Import:** `@erbium/ui/blocks/composer`

## Usage

```tsx
import { Composer } from "@erbium/ui/blocks/composer";

<Composer.Root
  scopeKey={threadId}
  label="Prompt"
  attachments={{ upload, target: "page" }}
  allowAttachmentsOnly
  onSubmit={send}
>
  <Composer.Frame>
    <Composer.Beam />
    <Composer.Status />
    <Composer.Input placeholder="Ask anything" />
    <Composer.Toolbar>
      <Composer.Attach>Attach files</Composer.Attach>
      <Composer.Submit />
    </Composer.Toolbar>
    <Composer.DropOverlay />
  </Composer.Frame>
  <Composer.FileErrors />
  <Composer.PastedText />
  <Composer.Error />
</Composer.Root>;
```

`onSubmit` receives the captured message, including Markdown, ordered reference parts and upload results. Resolve to accept the draft or reject when the user can safely retry. Use [delivery receipts](/docs/react/composer#messages-and-delivery) for ambiguous outcomes.

`Composer.Beam` sweeps once on mount and again on submission; pass `entrance={false}` to skip the first where mounting is nothing new, such as a saved chat. Pass `active` to orbit while the draft itself is being worked on, such as being translated; a streaming reply shows in the transcript, so leave the composer quiet then. Announce activity with `Composer.Status`, for example `activity="Thinking"`. Set `blocked` if the host cannot accept another message and place a Stop button in the toolbar when the agent can be interrupted.

## Follow-ups

Let the user write on while a reply runs. Add what they send to a [queue](/docs/react/composer#follow-ups) and render `Composer.Queue` above the frame. Keep it mounted while the queue is empty, since it also gives the draft its shortcuts.

```tsx
<Composer.Root
  scopeKey={threadId}
  label="Prompt"
  onSubmit={(message, { intent }) => {
    const id = queue.add(message);

    if (intent === "steer") {
      void queue.steer(id, steer);
    }
  }}
>
  <Composer.Queue queue={queue} onSteer={steer} stash={stash} />
  <Composer.Frame>…</Composer.Frame>
</Composer.Root>
```

It lists the prompts in order. Each can move up, go back into the composer to be edited, or be removed. A failed one shows its reason and Retry, and a paused queue shows Resume.

- `onSteer` gives a prompt to the reply that is running. Resolve `true` once the reply has taken it in, or `false` when it ended first, so the prompt waits for its own turn. Pass it only while a reply runs.
- `onSendNow` is for a host that can only interrupt: stop the reply, and the prompt goes out next. Such a host receives `intent: "steer"` for a draft sent now, and does the same with it.
- `stash` keeps unsent text while a prompt is edited, and brings it back after the send. Without it, or with a draft in it already, editing needs an empty composer.
- `readUploads` gives back the files of a prompt that is edited. Translate the buttons with `labels`.

## Stash

`Composer.Stash` lets the user set the draft aside with its files, to send something else first. It holds one draft. While there is one, a chip above the frame says so; it and the same shortcut bring the draft back and empty the stash, and its remove button discards the draft. With unsent text in the box, the two change places. Hover the chip to read the prompt: Markdown is rendered, and each file shows in the viewer its chip would use. Translate the chip with `labels`. It also comes back by itself after the next send. See [the stash](/docs/react/composer#stash) for storage.

```tsx
<Composer.Root scopeKey={threadId} label="Prompt" onSubmit={send}>
  <Composer.Stash stash={stash} />
  <Composer.Frame>…</Composer.Frame>
</Composer.Root>
```

## Shortcuts

| Keys | Where | What it does |
| --- | --- | --- |
| Enter | Draft | Sends, or queues while a reply runs |
| Mod+Enter | Draft | Steers the running reply with the draft |
| Mod+Enter | Empty draft | Steers with the first queued prompt |
| Arrow Up | Empty draft | Takes the last queued prompt back to edit it; with none, recalls the prompts sent before |
| Control+S on a Mac, Alt+S elsewhere | Draft | Stashes the draft, or swaps it with the stashed one |
| Control+S on a Mac, Alt+S elsewhere | Empty draft | Restores the stashed draft |
| Alt+Arrow Up, Alt+Arrow Down | Queued prompt | Moves it |
| Delete | Queued prompt | Removes it |

A composer that sends with Mod+Enter steers with Mod+Shift+Enter. Change or turn off a shortcut with `shortcuts={{ now: "Alt+Enter", edit: null }}` on `Composer.Queue` and `shortcut` on `Composer.Stash`. Keys can differ on a Mac: `{ mac: "Control+S", other: "Alt+S" }`. The box keeps the focus after a send, so they work right away. An open menu keeps its keys, and so does an input method.

## Agent work

`data` on the root goes with every prompt, so keep the choices the agent needs there: the machine, workspace, model or permissions. Compose the pickers from [Menu](/docs/components/menu) in the toolbar and [Toggle Group](/docs/components/toggle-group) above the frame.

```tsx
<Composer.Root data={settings} scopeKey={threadId} label="Task" onSubmit={send}>
  <Composer.Queue
    queue={queue}
    detail={({ data }) => data.model}
    onEdit={({ data }) => setSettings(data)}
  />
  …
</Composer.Root>
```

A queued prompt keeps the settings it was written with. `detail` shows them in its row, and `onEdit` gives them back when it is edited.

Show an [Approval](/docs/blocks/approval) or a [Questionnaire](/docs/components/questionnaire) in place of the frame with [`useComposerRequest`](/docs/react/composer#requests), and [Context Meter](/docs/blocks/context-meter) in the toolbar.

To add a shortcut of your own, call `useComposerShortcut("Alt+M", run)` from `@erbium/ui/lib/use-composer-shortcut` inside the root.

## Suggestions

`Composer.Input` brings its own menu: `@` offers the draft's attachments and the host's `context`, and `/` the plugins' commands. Name the list with `suggestionsLabel`. Pass `plugins` to the root. Plugins can add commands, mention providers, Tiptap extensions and one inline completion provider. Tab accepts the highlighted option or a completion when the menu is closed. Escape dismisses the active suggestion.

## Files

Configure `attachments` once on the root. The [dropzone](/docs/blocks/dropzone) accepts `accept`, `maxSize`, and `maxFiles` per batch. With `target: "page"`, files dropped anywhere on the page reach the active destination. Render `Composer.FileErrors` to announce rejected files.

Every file goes into the text as a chip at the caret. The chip shows its upload: a beam while it uploads, Retry when it fails. Hover a chip to preview it: an image, the text of a file, which scrolls and is rendered when it is Markdown, or a file in its viewer. It shows as soon as the file is attached, without waiting for the upload. Any other file shows its name in a tooltip. Click an image chip to open the shared gallery. Pass [`viewers`](/docs/editor/reference-preview#file-viewers) for other types, and those files show in them on hover and open there too. Remove a file with the button on its chip or with Backspace, and Undo brings it back. Use `resolve` for host references with a scope distinct from the draft. Pass `attached` for references that belong to the draft only while you show them, such as the image open in a [lightbox](/docs/blocks/lightbox#keeping-a-composer-under-the-image): its chip leads the draft, follows paging and leaves when the image closes. Deleting it keeps it out until the image changes. Keep durable resource IDs before accepting a message. The composer clears its uploads on acceptance of an unchanged draft.

To keep long pastes out of the text, set `largePaste: { minLength: 2000 }` in `attachments`. The paste becomes a text file, and `Composer.PastedText` offers to paste it as text instead.

With TanStack AI, use `fileContentSource` as the `upload` handler and send `composerContentParts(message)` as `sendMessage({ content })`. To show the message as it was written, keep `createComposerDraft(message.document)` in its `metadata` and render its attachments above the bubble with `ReferenceAttachment`.
