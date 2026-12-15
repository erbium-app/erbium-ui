---
title: "Composer"
description: "A Tiptap prompt with completion, commands, uploads and delivery feedback."
---

Use Composer for a prompt or a short discussion reply. The [headless Composer](/docs/react/composer) owns the editor and tracks whether the host accepted the draft.

**Import:** `@erbium/ui/blocks/composer`

## Usage

```tsx
import { useAttachmentManager } from "@erbium-ui/react/attachment-manager";
import { Composer } from "@erbium/ui/blocks/composer";

const manager = useAttachmentManager({ scope: threadId, upload });

<Composer.Root
  scopeKey={manager.scope}
  label="Prompt"
  attachments={manager}
  target="page"
  allowAttachmentsOnly
  onSubmit={send}
>
  <Composer.Frame>
    <Composer.Status />
    <Composer.Attachments manager={manager} />
    <Composer.Input placeholder="Ask anything" />
    <Composer.Suggestions />
    <Composer.Toolbar>
      <Composer.Attach>Attach files</Composer.Attach>
      <Composer.Submit />
    </Composer.Toolbar>
    <Composer.DropOverlay />
  </Composer.Frame>
</Composer.Root>;
```

`Composer.Status` plays a single border sweep when the prompt mounts. Return an object with `kind: "accepted"` and the original `operationId` when the host takes ownership. Keep the agent run separate. Set `blocked` while the host cannot receive more prompts and pass an activity label such as "Thinking" to `Composer.Status`. Place a Stop button in the toolbar when the host can interrupt the run.

## Suggestions

Provide `preset.completion.complete({ state, signal })` to suggest a literal suffix at the end of a paragraph. Cancel pending work on abort. Tab accepts the suffix and Escape dismisses it. Unaccepted hints stay outside the document. Use `Composer.Suggestions` with `label` and `sources` to offer commands and references. Each trigger accepts local items, an async loader or a list of named providers. The menu takes priority over completion.

## Files

Pass one [attachment manager](/docs/react/attachment-manager) per draft to `Composer.Root` as `attachments` and to `Composer.Attachments` as `manager`. Set `rules` for the picker, paste and drop. Use `target="page"` for page drops, `Composer.DropOverlay` for feedback and `Composer.Attach` in the toolbar. Mount `Composer.Suggestions` to let users type `@` and select attached files by name. Completed images appear as square thumbnails. The thumbnails and inline mentions share one Reference Preview. Hover to preview and click to open the image gallery. Supply additional resources as `context` and their preview lookup as `resolve`. Keep their scope distinct from the upload manager’s scope. Transfer durable resource IDs before accepting a draft. The composer clears its local uploads on acceptance of an unchanged draft.

See the [Dropzone composer example](/docs/blocks/dropzone) for simulated image uploads, previews and Undo.
