---
title: "Dropzone"
description: "Headless file intake: drops, pastes and the file picker through one set of rules, routed across the page."
---

`Dropzone.Root` receives files from a drop, a paste outside text fields and the file picker, and checks them against the same `accept`, `maxSize` and `maxFiles` rules. With `target="page"` it also receives files dropped anywhere on the page. One listener per document decides which dropzone receives each drop.

Use the [styled Dropzone](/docs/blocks/dropzone) for Erbium's dashed area, page overlay and upload cards.

**Import:** `@erbium-ui/react/dropzone`

## Anatomy

```tsx
import { Dropzone } from "@erbium-ui/react/dropzone";

<Dropzone.Root accept="image/*" onFiles={(files, details) => upload(files)}>
  <Dropzone.Trigger>Choose files</Dropzone.Trigger>
</Dropzone.Root>;
```

## API

### Root

Renders a `<div>` and a hidden file input. It takes `render`, and `className` as a string or a function of state.

| Prop | Type | Description |
| --- | --- | --- |
| `accept` | `string` | Accepted types, as in an input's `accept`: extensions, wildcards such as `image/*` and MIME types. |
| `maxSize` | `number` | The largest accepted file, in bytes. |
| `maxFiles` | `number` | The most files a batch may add. The first ones are kept. |
| `target` | `"self" \| "page"` | `page` also receives files dropped anywhere on the page. Defaults to `self`. |
| `disabled` | `boolean` | Rejects every file with `disabled` and keeps the browser from opening it. |
| `onFiles` | `(files, details) => void` | The accepted files, and `{ rejected, origin, event }`. Also called when every file was rejected. |

| Attribute        | Present when                                    |
| ---------------- | ----------------------------------------------- |
| `data-dragging`  | Files are dragged and would land here.          |
| `data-drag-over` | The pointer is over this element during a drag. |
| `data-disabled`  | The dropzone is disabled.                       |

Each rejection has a `reason`: `folder`, `empty`, `type`, `size`, `count` or `disabled`. A file that breaks several rules reports the first in that order.

### Trigger

Renders a `<button>` that opens the file picker. It is disabled with the dropzone.

### useDropzone

Returns the state with `open()` and `addFiles(files, origin)`, so an editor's own paste or drop handler can send files through the same rules.

## Routing

- The dropzone under the pointer receives the drop. A disabled one blocks it.
- Otherwise the page dropzone that was used or mounted most recently receives it. A dialog that mounts its own page dropzone takes over while it is open.
- Drags of text, links or content from the page are left alone, and so is a drop an inner handler already took.
- A paste inside a text field or editor stays there.

The drag clears when it leaves the window, is canceled or goes quiet.

## Server-safe helpers

`checkFiles(files, rules)`, `isFileAccepted(file, accept)`, `acceptAttribute(accept)`, `isFileTransfer(types)` and `formatFileSize(bytes, locale)` also run on the server.
