---
title: "Cropper"
description: "Crop an image or a video frame with a fixed window or a resizable selection."
---

## Usage

The cropper covers two kinds of cropping. `CropperFrame` is a fixed window that the media moves and zooms under, for avatars and covers. `CropperSelection` is a box that is moved and resized over the media, for free-form edits. Render one of them to choose. Both work by mouse, touch, pen, wheel and keyboard. The behavior comes from the [unstyled Cropper](/docs/react/cropper) in `@erbium-ui/react`; this component adds the design.

**Import:** `@erbium/ui/components/cropper`

```tsx
import {
  Cropper,
  CropperControls,
  CropperFrame,
  CropperImage,
  CropperViewport,
} from "@erbium/ui/components/cropper";
```

```tsx
<Cropper aspectRatio={1}>
  <CropperViewport aria-label="Crop photo">
    <CropperImage src="/photo.jpg" />
    <CropperFrame />
  </CropperViewport>
  <CropperControls />
</Cropper>
```

## Composition

```text
Cropper
├── CropperViewport
│   ├── CropperImage or CropperVideo
│   ├── CropperFrame
│   │   └── CropperGrid
│   ├── CropperSelection (in place of CropperFrame)
│   │   ├── CropperGrid
│   │   └── CropperHandles
│   └── CropperDescription
└── CropperControls
    ├── CropperZoom
    ├── CropperRotate
    ├── CropperFlip
    └── CropperReset
```

The viewport is `h-80` by default; size it with `className`. Its padding insets the frame and the workspace. `CropperFrame`, `CropperSelection` and `CropperControls` come with their contents, and children replace them. The controls read the cropper from context, so place them anywhere inside `Cropper`. `CropperZoom` is a slider between zoom out and zoom in buttons; name them with `zoomOutLabel` and `zoomInLabel`.

## Saving

`useCropper()` returns `{ state, actions }` inside a `Cropper`. `actions.getBlob(options)` draws the current crop at the media's own resolution, and `actions.getCanvas(options)` returns the canvas. Both need `state.ready`.

```tsx
const { actions } = useCropper();

const blob = await actions.getBlob({
  maxSize: { width: 512 },
  quality: 0.9,
  type: "image/webp",
});
```

An image from another origin needs `crossOrigin="anonymous"` on `CropperImage` and CORS headers from its server, or the browser refuses to export its pixels.

## Props

See the [unstyled Cropper](/docs/react/cropper) for every prop, the styling attributes and the keyboard.

## Accessibility

The viewport is one tab stop that takes the whole keyboard: arrows move, `+` and `-` zoom, `R` rotates, `H` and `V` flip, and Alt with the arrows resizes a selection. Give it an `aria-label` that names the task. Its instructions are read with it, and changes are announced when they end. The frame, selection and handles are hidden from assistive technology, and each control button has a label.
