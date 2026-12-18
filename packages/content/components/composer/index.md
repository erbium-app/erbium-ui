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
    <Composer.Attachments />
    <Composer.Input placeholder="Ask anything" />
    <Composer.Suggestions />
    <Composer.Toolbar>
      <Composer.Attach>Attach files</Composer.Attach>
      <Composer.Submit />
    </Composer.Toolbar>
    <Composer.DropOverlay />
  </Composer.Frame>
  <Composer.FileErrors />
  <Composer.Error />
</Composer.Root>;
```

`onSubmit` receives the captured message, including Markdown, ordered reference parts and upload results. Resolve to accept the draft or reject when the user can safely retry. Use [delivery receipts](/docs/react/composer#messages-and-delivery) for ambiguous outcomes.

`Composer.Beam` sweeps once on mount and again on submission. Pass `active` to orbit while an agent is working. Announce activity with `Composer.Status`, for example `activity="Thinking"`. Set `blocked` if the host cannot accept another message and place a Stop button in the toolbar when the agent can be interrupted.

## Suggestions

Pass `plugins` to the root and mount `Composer.Suggestions` once. The menu automatically includes attachments and host `context` under `@`. Plugins can add commands, mention providers, Tiptap extensions and one inline completion provider. Tab accepts the highlighted option or a completion when the menu is closed. Escape dismisses the active suggestion.

## Files

Configure `attachments` once on the root. The [dropzone](/docs/blocks/dropzone) accepts `accept`, `maxSize`, and `maxFiles` per batch. With `target: "page"`, files dropped anywhere on the page reach the active destination. Render `Composer.FileErrors` to announce rejected files.

Images appear as square thumbnails. Hover a thumbnail or inline mention to preview it and click to open the shared gallery. Use `resolve` for host references with a scope distinct from the draft. Host references the draft attaches, from `context` or `attached`, show as tiles drawn from it. Pass `attached` for references that belong to the draft only while you show them, such as the image open in a [lightbox](/docs/blocks/lightbox#keeping-a-composer-under-the-image): a strip keeps the image the reader is looking at, and its remove badge hides it until the image changes. Keep durable resource IDs before accepting a message. The composer clears its uploads on acceptance of an unchanged draft.
