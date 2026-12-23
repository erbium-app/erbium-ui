---
title: "Reference Preview"
description: "Build a gallery from mentions and thumbnails that point to the same resources."
---

Use the [styled Reference Preview](/docs/editor/reference-preview) for the hover card, inline chip and lightbox. This entry also works in a read-only transcript without Tiptap.

**Import:** `@erbium-ui/react/reference-preview`

## Anatomy

```tsx
import {
  collectGallery,
  useReferenceGallery,
} from "@erbium-ui/react/reference-preview";

const { triggers, register, finalFocus } = useReferenceGallery();
const slides = opened ? collectGallery(triggers, opened, resolve) : [];
```

## API

- `register(element, reference)` adds a mounted trigger. Return its cleanup from the effect that registers it.
- `referenceKey(reference)` identifies a resource by its scope and ID. A label is display text.
- `collectGallery(triggers, opened, resolve)` orders triggers by document position and merges repeated references. Resolve each item to a status and optional `image`, `thumbnail` or `full` image. Images that are not `unavailable` or `denied` join the gallery, unless you pass a fourth argument, `isViewable(reference, resolution)`, to choose. The opened resource always keeps a slide so the viewer can explain a missing image.
- `readTextPreview(type, bytes)` gives the text of a file for a quick look, or `null` for other files. It cuts at `TEXT_PREVIEW_BYTES`, 128 KB, and marks the cut with an ellipsis when you pass more.
- `matchMediaType(viewers, type)` picks from a map of media types, such as `application/pdf` or `text/*`. An exact type wins over its family.
- Pass `finalFocus` to the viewer's `finalFocus`, such as the one on `Lightbox.Root`. Focus returning to a trigger inside an editor goes to its editable ancestor instead.
