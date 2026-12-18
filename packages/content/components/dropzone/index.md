---
title: "Dropzone"
description: "File intake by drop, paste and picker, with uploads, attachments and previews."
---

A dropzone takes files from a drop, a paste or the file picker and checks all three against the same rules. A dashed area with centered text gives a form its upload field. A composer can take files dropped anywhere on the page and shows an overlay while they are dragged. Each upload appears as an attachment card with its progress, and an editor stores only references to the files.

**Import:** `@erbium/ui/blocks/dropzone`

The registry installs the block with Attachment and Icon, and adds `@erbium-ui/react` for the [dropzone](/docs/react/dropzone), [upload](/docs/react/upload) and [attachment manager](/docs/react/attachment-manager) primitives.

## Usage

```tsx
import { useUploadIds, useUploadStore } from "@erbium-ui/react/upload";
import {
  Dropzone,
  DropzoneArea,
  DropzoneDescription,
  DropzoneTitle,
  UploadAttachment,
} from "@erbium/ui/blocks/dropzone";

const uploads = useUploadStore({ upload: sendFile });
const ids = useUploadIds(uploads);

<Dropzone
  accept="image/*,.pdf"
  maxSize={10_000_000}
  onFiles={(files) => uploads.add(files)}
>
  <DropzoneArea>
    <DropzoneTitle>Drop files or click to upload</DropzoneTitle>
    <DropzoneDescription>Images or PDF, up to 10 MB</DropzoneDescription>
  </DropzoneArea>
</Dropzone>;

{
  ids.map((id) => <UploadAttachment key={id} store={uploads} id={id} />);
}
```

## Composition

```text
Dropzone
├── DropzoneArea
│   ├── DropzoneTitle
│   └── DropzoneDescription
└── DropzoneOverlay

UploadAttachment
└── Attachment, as a card or an image tile, with status, retry and remove
```

`Dropzone` owns no surface. It places the overlay and exposes the drag to its parts: `data-dragging` while files would land in it, `data-drag-over` while the pointer is over it, and `data-disabled`. `DropzoneArea` is the dashed area, and it is also the picker button, so its text is the button's name. `DropzoneOverlay` covers the surface it is placed in while files are dragged. `UploadAttachment` follows one upload, so progress re-renders that attachment alone. It shows a card with the name and status, such as "Uploading · 42%", and a beam laps the rim until the upload settles. Set `imageLayout="tile"` to show images as tiles, as the composer does; the shape stays the same in every state. Pass `trigger`, such as a `LightboxTrigger`, to open a finished upload; while it uploads or after it fails there is nothing to open, and a failed one offers Retry.

## The flow

1. **Intake.** A drop, a paste outside text fields or a picked file reaches `onFiles(files, details)`. The rules `accept`, `maxSize` and `maxFiles` apply the same way to all three. Valid files are kept even when others in the batch are rejected. `details.rejected` lists the rest with a reason: `type`, `size`, `count`, `empty`, `folder` or `disabled`. Show them inline next to the dropzone. `details.origin` is `drop`, `paste` or `picker`.
2. **Upload.** The upload store queues files, runs a few at a time and reports progress. Your `upload(file, { signal, onProgress })` sends one file and resolves with whatever identifies it on your server. Pass `signal` to the request so a removed file stops uploading. When every byte is sent the status becomes `processing` until your function resolves, which covers server-side checks.
3. **Attach.** In a composer, the attachment manager turns files into references that the editor stores, and keeps the files and their uploads outside the document. Progress never changes the document.
4. **Preview.** A reference preview resolves each reference from the upload store: a loading state while it uploads, and the local preview once it is done. Uploaded images show the same local preview without downloading the file again.
5. **Send.** `manager.blockers()` lists attachments that are not ready yet. Disable sending until it is empty. After sending, call `manager.release()` to free files that no draft refers to anymore.

## Direct uploads to storage

To send files straight from the browser to object storage, such as Cloudflare R2 or S3, sign each attempt on your server and send the bytes with `XMLHttpRequest`, which reports upload progress where `fetch` does not. `upload` runs again for every retry, so an expired URL is replaced by a fresh one. Resolve only once your server has confirmed the object: the attachment shows "Processing" from the last byte until then.

```ts
const sendFile: UploadHandler<string> = async (
  file,
  { signal, onProgress }
) => {
  const { url, key } = await signUpload(file, { signal }); // your server: a presigned PUT URL

  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    request.setRequestHeader("Content-Type", file.type);
    request.upload.onprogress = (event) =>
      onProgress(event.loaded, event.total);
    request.onload = () =>
      request.status < 300 ? resolve() : reject(new Error("Upload failed"));
    request.onerror = () => reject(new Error("Upload failed"));
    signal.addEventListener("abort", () => request.abort(), { once: true });
    request.send(file);
  });

  await confirmUpload(key, { signal }); // your server: check the object and record it

  return key;
};
```

Removing an attachment aborts its request, but a file that was fully sent stays in the bucket. Clear objects that were never confirmed with a lifecycle rule on an upload prefix.

## Page drops

Give a composer `target="page"`, and files dropped anywhere on the page go to it. Place `DropzoneOverlay` inside the composer's surface. It shows with a dashed border and centered text while files are dragged, so the user sees where they will land.

```tsx
<Editor className="rounded-xl surface-field" extensions={extensions}>
  <Dropzone target="page" accept="image/*" onFiles={attach}>
    <EditorContent />
    <DropzoneOverlay>Drop images to attach</DropzoneOverlay>
  </Dropzone>
</Editor>
```

One dropzone receives each drop:

- The dropzone under the pointer, when there is one. A disabled one rejects the files and keeps the browser from opening them.
- Otherwise, the page dropzone the user worked in or opened most recently. A dialog with its own page dropzone takes drops while it is open, and the composer takes them back when it closes.

Text, links and content dragged within the page are left alone, and so is a drop that an editor has already handled. The overlay clears when the drag leaves the window or is canceled.

## In a composer

The [Composer](/docs/blocks/composer) wires up file intake and editor history. Configure `attachments={{ upload, target: "page" }}` on its root. Use `Composer.Attachments` to present uploaded images as tiles and other files as cards. A finished image opens in the lightbox the mentions share.

## In a standalone editor

```tsx
const manager = useAttachmentManager({ scope: draftId, upload: sendFile });

const rules = { accept: "image/*", maxSize: 20_000_000 };
const { attach, clipboard, onDocumentChange, rejected } = useEditorAttachments(
  manager,
  rules
);
const extensions = useMemo(
  () =>
    createComposerExtensions({
      clipboard,
      extensions: createEditorReferenceExtensions(),
    }),
  [clipboard]
);

<Editor
  label="Prompt"
  extensions={extensions}
  onDocumentChange={onDocumentChange}
>
  <PromptDropzone attach={attach} rules={rules} />
</Editor>;
```

Use `useEditorAttachments` from `@erbium-ui/react/editor`. Inside `PromptDropzone`, get the editor with `useEditorInstance()` and pass the same rules to `Dropzone` with `onFiles={(files, details) => attach(editor, files, details)}`. Display the file names and reasons from `rejected` in a live region. The clipboard handles file paste inside the editor. Each batch attaches in one Undo step without moving focus.

The editor is the source of truth for what is attached. Removing an attachment with `detachEditorReference` cancels its upload but keeps the file. Undo brings back the reference, and the upload resumes. Identical files are skipped and returned as `duplicates`; pass `duplicates: "allow"` to keep them. A new `scope` starts a new manager, so files never move between drafts.

## Accessibility

`DropzoneArea` is a button: Enter or Space opens the picker, and its title and description are its name. A drop never moves focus. The overlay is hidden from assistive technology. Announce rejected files in a live region, such as an `<output>`, as the examples do. Each attachment card names its file, and its Retry and Remove buttons name the file they act on. Under reduced motion the overlay appears without a fade.
