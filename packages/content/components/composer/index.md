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

Let the user write on while a reply runs. Add what they send to a [queue](/docs/react/composer#follow-ups) and render `Composer.Queue` above the frame.

```tsx
<Composer.Root scopeKey={threadId} label="Prompt" onSubmit={queue.add}>
  <Composer.Queue queue={queue} onSendNow={stop} />
  <Composer.Frame>…</Composer.Frame>
</Composer.Root>
```

It lists the prompts in order. Each can move up, go back into an empty composer to be edited, or be removed. A failed one shows its reason and Retry, and a paused queue shows Resume. Pass `onSendNow` where the reply can be interrupted for a prompt, and `readUploads` to give back the files of a prompt that is edited. Translate the buttons with `labels`.

## Suggestions

`Composer.Input` brings its own menu: `@` offers the draft's attachments and the host's `context`, and `/` the plugins' commands. Name the list with `suggestionsLabel`. Pass `plugins` to the root. Plugins can add commands, mention providers, Tiptap extensions and one inline completion provider. Tab accepts the highlighted option or a completion when the menu is closed. Escape dismisses the active suggestion.

## Files

Configure `attachments` once on the root. The [dropzone](/docs/blocks/dropzone) accepts `accept`, `maxSize`, and `maxFiles` per batch. With `target: "page"`, files dropped anywhere on the page reach the active destination. Render `Composer.FileErrors` to announce rejected files.

Every file goes into the text as a chip at the caret. The chip shows its upload: a beam while it uploads, Retry when it fails. Hover a chip to preview it. Click an image chip to open the shared gallery; other files have no viewer yet and open nothing. Deleting a chip removes the file, and Undo brings it back. Use `resolve` for host references with a scope distinct from the draft. Pass `attached` for references that belong to the draft only while you show them, such as the image open in a [lightbox](/docs/blocks/lightbox#keeping-a-composer-under-the-image): its chip leads the draft, follows paging and leaves when the image closes. Deleting it keeps it out until the image changes. Keep durable resource IDs before accepting a message. The composer clears its uploads on acceptance of an unchanged draft.

To keep long pastes out of the text, set `largePaste: { minLength: 2000 }` in `attachments`. The paste becomes a text file, and `Composer.PastedText` offers to paste it as text instead.

With TanStack AI, use `fileContentSource` as the `upload` handler and send `composerContentParts(message)` as `sendMessage({ content })`. To show the message as it was written, keep `createComposerDraft(message.document)` in its `metadata` and render its attachments above the bubble with `ReferenceAttachment`.
