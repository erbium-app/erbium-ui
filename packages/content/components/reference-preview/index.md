---
title: "Reference Preview"
description: "Inline mentions of images and other resources, with a shared quick look and lightbox."
---

A reference names a resource the host owns, such as an attached image or one from earlier in the chat. `ReferenceMention` shows it in running text. `ReferencePreview` gives every mention and thumbnail inside it one quick look and one [Lightbox](/docs/blocks/lightbox). The editor binding draws the same mentions in a prompt.

**Import:** `@erbium/ui/blocks/reference-preview`, `@erbium/ui/components/inline-reference` and `@erbium/ui/editor/editor-reference`

Use the [headless Reference Preview](/docs/react/reference-preview) for a custom gallery.

## Usage

Wrap the surface in `ReferencePreview` and resolve each reference from host state. Labels never identify anything: resolve by `scope` and `id`.

```tsx
import {
  ReferenceMention,
  ReferencePreview,
} from "@erbium/ui/blocks/reference-preview";

<ReferencePreview
  resolve={(reference) => media.status(reference.scope, reference.id)}
  renderActions={(reference) => (
    <Button
      size="xs"
      variant="secondary"
      onClick={() => saveAsElement(reference)}
    >
      Save as Element
    </Button>
  )}
>
  <p>
    Use <ReferenceMention reference={lighting} /> for lighting.
  </p>
</ReferencePreview>;
```

`resolve(reference)` returns `{ status, label?, source?, thumbnail?, image?, full?, text?, file?, progress? }`, or `undefined` for anything it does not know. Status is `ready`, `loading`, `unavailable`, `denied` or `failed`. `image`, `text` and `file` show as soon as you return them, also while `loading` or after `failed`, so a file can be seen before it is uploaded. `unavailable` and `denied` never show any. Pass a small `thumbnail` URL for the inline [Chip](/docs/components/chip). Return a preview-sized `image`, not the original upload, and optionally a larger `full` image with its `width` and `height` for the lightbox. The lightbox loads it only when it opens and falls back to `image`. `progress` from 0 to 1 labels a loading upload.

For a file that is not an image, return its content as `text` and the quick look shows it, scrolling when it is long. `readTextPreview(type, bytes)` from `@erbium-ui/react/reference-preview` reads up to 128 KB from a file's bytes, ends in an ellipsis where it cuts, and gives `null` for anything that is not text. A [composer](/docs/blocks/composer) does this for its own uploads, so a pasted text file shows its text.

## File viewers

What a reference shows follows from what you give for it, the same on every surface:

| Reference | Hover or focus | Click, tap or Enter |
| --- | --- | --- |
| An image | The image in the quick look | The lightbox, with zoom |
| A file with a viewer | The viewer in the quick look, or `image` if you return one | The viewer in the lightbox |
| A text file without one | Its `text` in the quick look, which scrolls | Nothing |
| Any other file, such as an EPUB | Its name and status in a tooltip | Nothing |

To show a file type, pass `viewers`, keyed by media type or by family, such as `text/*`, and return the `file` from `resolve`. `Composer.Root` takes the same `viewers` for the draft's files.

```tsx
const PdfViewer = ({ file, reference, view }: ReferenceViewerProps) => (
  <iframe
    src={view === "preview" ? `${file.src}#toolbar=0` : file.src}
    title={reference.label}
    className="size-full"
  />
);

// Outside the component, so the object stays the same.
const viewers = { "application/pdf": PdfViewer };

<ReferencePreview
  viewers={viewers}
  resolve={() => ({
    status: "ready",
    file: { src: "/files/report.pdf", type: "application/pdf" },
  })}
/>;
```

One viewer serves both places and fills the box it is given. `view` is `"preview"` in the quick look, which scrolls when the viewer is taller, and `"full"` in the lightbox, where the file shares the gallery with the images. It is mounted only while it shows. To keep a heavy file from loading on hover, return an `image` of it, such as its first page. No viewer ships yet. Files come from people, so never show an HTML or SVG file in a frame without `sandbox`: an upload's `src` is a URL of your own origin.

`renderActions` adds optional host actions such as Save as Element only while the resource is ready. Recheck authorization when executing an action. A thumbnail download failure shows a fallback and leaves the resource status with the host. The block calls nothing itself and needs no backend.

## Composition

```text
ReferencePreview
├── ReferenceMention
├── ReferencePreviewTrigger
│   └── any button
├── ReferenceViewerTrigger
│   └── AttachmentTrigger
├── ReferenceAttachment
├── (one shared HoverCard)
│   └── InlineReferencePreview
│       ├── InlineReferencePreviewMedia
│       │   └── an image, a file viewer or InlineReferencePreviewText
│       └── InlineReferencePreviewLabel
├── (a Tooltip, where there is nothing to look at)
└── (one shared Lightbox)
    ├── LightboxHeader
    │   └── LightboxCaption
    ├── LightboxZoom, a file viewer, or the status card when not ready
    └── LightboxFooter
        └── actions
```

`ReferencePreviewTrigger` turns any button into a trigger for a reference, with the quick look on hover and the lightbox on activation. A trigger that already shows the image, such as an attachment tile, needs no quick look: use `ReferenceViewerTrigger`, which only opens the lightbox and joins the same gallery. While another lightbox in the same [provider](/docs/blocks/lightbox#provider) is in view, such as when a composer is moved under its image, the trigger is disabled, so viewers never stack. Render it as an `AttachmentTrigger` around `AttachmentMedia variant="image"`, and draw the thumbnail with `ReferencePreviewImage` so the lightbox grows from that image and shrinks back into it. Mentions do this for their inline thumbnail. `ReferenceAttachment` is that tile, drawn from the resolution: the counterpart of `UploadAttachment` for resources the host already holds, with the name and any state in its tooltip and a remove badge when you pass `onRemove`. `InlineReference` and the `InlineReferencePreview` parts are the presentation alone, for surfaces that compose their own overlay.

## Interaction

Hovering or focusing a mention shows the quick look: one card of a fixed size, with the content above and the name and any status below. When there is nothing to look at, as for a file without a [viewer](#file-viewers) or one you may not see, a tooltip gives the name and status instead. Attachment tiles skip it, since they already show the image, and show their name in a tooltip. It stays open while the pointer crosses into it, and Escape closes it without moving focus. A click, tap or Enter opens the lightbox at that image. The lightbox holds every distinct image referenced inside the `ReferencePreview`, in document order, so a message's attachment tiles and its mentions page through one gallery. Repeated mentions and the thumbnail of the same image share a slide. The name and optional host actions sit below the image. A reference without content to show joins only when it is the one opened, and shows its state there. A file that is not an image joins the gallery when you give a [viewer](#file-viewers) for its type. Without one its mention or card opens nothing. `isImageReference(reference)` tells an image from any other file. Escape closes the lightbox without reaching the chat, so a chat's Escape does not also stop a run. Focus returns to the trigger, or to the editor and its selection when the trigger is a mention in a prompt. Touch opens the lightbox directly.

## In the editor

Add the binding to the composer preset, wrap the editor in `ReferencePreview`, and offer permitted resources from the `@` menu with `editorReferenceItem`. See [inline references](/docs/react/editor#inline-references) for the document model, attachment commands and agent projection.

```tsx
import { createEditorReferenceExtensions } from "@erbium/ui/editor/editor-reference";

const extensions = createComposerExtensions({
  extensions: createEditorReferenceExtensions(),
});
```

In the editor, a mention under the pointer shows a remove button at its end, over the faded name, and touch screens always show it. It removes that mention alone, in one Undo step, as Backspace does. Outside the editor, pass `onRemove` to `ReferenceMention` for the same button. The caret moves past a mention and it stays out of the Tab order. Select it and press Enter to open it in the lightbox. Prompt submission is suppressed while it is selected. In a read-only editor or message, Tab reaches each mention.

## Attachments and access

A draft's attachments are the references in its text. `detachEditorReference` removes every mention of one in one Undo step, and Undo brings them back together. A failed upload whose resolution carries `retry` shows a Retry button after its name. Keep the host resource while Undo can restore it, and check access again when it does. When access is lost from outside, leave the draft alone and resolve the reference as `unavailable` or `denied`. Never delete the host asset from the editor.
