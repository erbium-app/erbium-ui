---
title: Surfaces
description: "Surface styles for layers and interaction states."
---

Surface utilities express the role of an element: a panel, control, field, overlay, modal, or well. Each role supplies the shared face, edge, shadow, and highlight treatment used by Erbium components.

Explore the surface ladder, colored surfaces, nested roles, and interaction states below. Compose the existing roles when creating application layouts so their visual treatment stays consistent with the component library.

## States

States come from the element, never from extra classes, and look the same in both themes.

- **Hover and press:** links, buttons, comboboxes, tabs and choice controls tint their face with `accent` on hover and `accent-pressed` on press. Read-only controls stay still.
- **Focus:** `:focus-visible` turns the rim the `ring` colour. Text entry shows its caret instead, and elements without a surface get a 2px `ring` outline.
- **Invalid:** `aria-invalid` turns the rim `error`. When the flag sits on a child, the field, or a data attribute, add `surface-invalid` with the variant that detects it, such as `has-aria-invalid:surface-invalid`.
- **Disabled:** one recipe, 50% opacity. Raised roles (`surface-control`, `surface-field`, `surface-fill-*`) also drop to their hairline, losing the catchlight and drop shadow. A selected control keeps its tint. Rows and other parts without a surface use the opacity alone.

## Image hairlines

Apply `image-hairline` to a wrapper that fits the visible image. The utility paints a 0.5px inset shadow on an overlay that follows the wrapper’s radius. The edge uses translucent black at 10% in light mode and white at 12% in dark mode. The image pixels show through the shadow, so its appearance changes with the photo. The overlay takes up no layout space and lets pointer events pass through.

```tsx
<div className="image-hairline overflow-hidden rounded-lg">
  <img className="block w-full object-cover" src={photo.src} alt={photo.alt} />
</div>
```

Avatars, image attachments, item media, image controls, CardMedia, and Lightbox apply the treatment where they own the image surface. Keep focus and selection borders on the interactive control, outside the image edge. For custom layouts, put the utility on the image wrapper so the hairline follows the photo even when the surrounding control has padding.

The treatment follows the [Ramka default Lightbox preset](https://ramka.dev/presets/default).
