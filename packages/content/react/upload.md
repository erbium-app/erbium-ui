---
title: "Upload"
description: "A headless upload store: queueing, progress, cancellation, retries and local previews outside React state."
---

The upload store keeps each file's upload outside any component or editor. It runs a few uploads at a time, reports progress, cancels and retries, and creates local previews. A component follows one upload with `useUpload`, so progress re-renders that component alone.

Use the [styled Dropzone](/docs/blocks/dropzone) for Erbium's upload cards.

**Import:** `@erbium-ui/react/upload`

## Anatomy

```tsx
import {
  useUpload,
  useUploadIds,
  useUploadStore,
} from "@erbium-ui/react/upload";

const uploads = useUploadStore({
  upload: async (file, { signal, onProgress }) => {
    const { url, key } = await presign(file);

    await put(url, file, { signal, onProgress });

    return key;
  },
});

const ids = useUploadIds(uploads);
const upload = useUpload(uploads, id);
```

## API

### useUploadStore

Creates a store owned by the component and clears it on unmount, which aborts running uploads and revokes previews.

| Option | Type | Description |
| --- | --- | --- |
| `upload` | `(file, context) => Promise<Result>` | Sends one file. Resolve once the server has accepted it. The latest function is used for each attempt. |
| `concurrency` | `number` | How many files upload at once. Defaults to 3. |

The context has `id`, `attempt`, `signal` and `onProgress(loaded, total?)`. Pass `signal` to the request. Progress and results from a canceled or replaced attempt are ignored.

### Store

| Member | Description |
| --- | --- |
| `add(files)` | Queues files and returns their ids. |
| `adopt(id, file, result)` | Holds a file the host already has under a known id, as done with its result. |
| `cancel(id)` | Stops an upload and keeps the file for a retry. |
| `retry(id)` | Sends a failed or canceled upload again as a new attempt. |
| `remove(id)` | Stops an upload, forgets it and revokes its preview. |
| `clear()` | Removes every upload. |
| `get(id)` | The upload, or `undefined`. |
| `ids()` | Every id in order. The array changes only when uploads are added or removed. |
| `previewUrl(id)` | A local object URL, created on first use and revoked on removal. |
| `previewText(id)` | The text of a file, up to its first 128 KB. `null` until it is read, which the first call starts and listeners hear, and for a file that is not text. |
| `subscribe(listener)` | Calls the listener on every change. |

An upload has `file`, `status`, `loaded`, `total`, `result`, `error` and `attempt`. Its status is `queued`, `uploading`, `processing`, `done`, `error` or `canceled`. `processing` means every byte was sent and the upload function has not resolved yet.

### Hooks

- `useUploadIds(store)` returns the ids and re-renders when uploads are added or removed.
- `useUpload(store, id)` returns one upload and re-renders when it changes.

`createUploadStore(options)` creates a store outside React.
