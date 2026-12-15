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

const { triggers, register, focus } = useReferenceGallery();
const slides = opened ? collectGallery(triggers, opened, resolve) : [];
```

## API

- `register(element, reference)` adds a mounted trigger. Return its cleanup from the effect that registers it.
- `referenceKey(reference)` identifies a resource by its scope and ID. A label is display text.
- `collectGallery(triggers, opened, resolve)` orders triggers by document position and merges repeated references. Resolve each item to a status and optional `image`, `thumbnail` or `full` image. Only ready images join the gallery. The opened resource always keeps a slide so the viewer can explain a missing image.
- Call `focus.track(element)` on activation and `focus.onOpenChange(open)` when the viewer changes state. Call `focus.handOff(element)` when the trigger receives focus. A returning editor trigger passes focus back to its editable ancestor.
