---
title: "Attachment Manager"
description: "Connects uploads to the attachment references an editor stores, through removal, Undo and sending."
---

An attachment manager turns files into references that a draft stores, and keeps the files and their uploads outside the document. The draft stays the source of truth: removing a reference cancels its upload, and Undo resumes it. Progress never changes the document.

Use the [styled Dropzone](/docs/blocks/dropzone) to see the whole flow in a composer.

**Import:** `@erbium-ui/react/attachment-manager`

## Anatomy

```tsx
import {
  useAttachmentManager,
  useAttachments,
} from "@erbium-ui/react/attachment-manager";
import {
  attachEditorReferences,
  readEditorAttachments,
} from "@erbium-ui/react/editor/reference";

const manager = useAttachmentManager({ scope: draftId, upload: sendFile });

const { added } = manager.add(files);
runEditorCommand(editor, attachEditorReferences(added), editor.chain());

<Editor onDocumentChange={(doc) => manager.sync(readEditorAttachments(doc))} />;
```

## API

### useAttachmentManager

Creates a manager for `scope` and clears it on unmount. A new `scope` starts a new manager, so files never move between drafts.

| Option | Type | Description |
| --- | --- | --- |
| `scope` | `string` | The draft the references belong to. |
| `upload` | `(file, context) => Promise<Result>` | Sends one file, as in the [upload store](/docs/react/upload). |
| `kind` | `(file) => string` | The reference kind. Defaults to `image` for images and `file` otherwise. |
| `duplicates` | `"skip" \| "allow"` | Whether an identical file is attached again. Defaults to `skip`. |
| `concurrency` | `number` | How many files upload at once. Defaults to 3. |

### Manager

| Member | Description |
| --- | --- |
| `add(files)` | Starts uploads and returns `{ added, duplicates }`. `added` are references to attach. |
| `remove(id)` | Detaches a reference and cancels its upload. |
| `sync(references)` | Matches the attached list to the draft. A returning reference resumes its upload. |
| `attachments()` | The attached references in order. |
| `status(reference)` | `pending`, `ready`, `failed` or `missing`. |
| `blockers()` | Attachments that cannot be sent yet. Empty when all are ready. |
| `release()` | Forgets files no reference points to, such as after sending. |
| `clear()` | Removes everything. |
| `uploads` | The underlying [upload store](/docs/react/upload), for progress and previews. |

Identical files are matched by name, size, type and modification time.

### Hooks

- `useAttachments(manager)` returns the attached references and re-renders when the list changes, not on progress.
- `useAttachmentStatus(manager, reference)` returns one attachment's status.

`createAttachmentManager(options)` creates a manager outside React.
