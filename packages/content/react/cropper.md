---
title: "Cropper"
description: "Headless image and video cropper with a fixed frame or a resizable selection."
---

A cropper for images and video frames. It owns the geometry, gestures, keyboard and export, and has no styles beyond the positioning those need.

Use [styled Cropper](/docs/components/cropper) for Erbium's mask, handles, grid and controls.

**Import:** `@erbium-ui/react/cropper`

## Anatomy

```tsx
import { Cropper } from "@erbium-ui/react/cropper";

<Cropper.Root aspectRatio={1}>
  <Cropper.Viewport aria-label="Crop photo" className="viewport">
    <Cropper.Image src="/photo.jpg" />
    <Cropper.Frame className="frame" />
  </Cropper.Viewport>
  <Cropper.Rotate>Rotate</Cropper.Rotate>
  <Cropper.Reset>Reset</Cropper.Reset>
</Cropper.Root>;
```

The root chooses the kind of crop, and each has its own overlay:

- `Cropper.Root` with `Cropper.Frame` is a fixed window. The media pans and zooms under it, and the crop always fills it. Without `aspectRatio` it takes the viewport's shape.
- `SelectionCropper.Root` with `SelectionCropper.Selection` is a box over the media that is moved and resized. Without `aspectRatio` it is free. It renders all eight `Handle`s unless given children.

```tsx
import { SelectionCropper } from "@erbium-ui/react/cropper";

<SelectionCropper.Root>
  <SelectionCropper.Viewport aria-label="Crop image" className="viewport">
    <SelectionCropper.Image src="/photo.jpg" />
    <SelectionCropper.Selection className="selection" />
  </SelectionCropper.Viewport>
</SelectionCropper.Root>;
```

The other parts are the same under both names. `Video` takes the place of `Image`. `Description` replaces the default screen reader instructions. `Flip` takes `axis="x"` or `"y"`, and `Rotate` takes `direction`.

## Value

The value is `{ crop: { x, y, width, height }, rotation, flipX, flipY }`. The crop is in the pixels of the media after mirroring and turning, so it survives any resize. Rotation is in quarter turns. A value outside the media or the limits is shown clamped, and `null` shows the default crop.

## Root props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `CropperValue \| null` |  | The crop. Controlled. |
| `defaultValue` | `CropperValue \| null` |  | Initial crop when uncontrolled. |
| `onValueChange` | `(value, details) => void` |  | Each change. `details.reason` is `pointer`, `pinch`, `wheel`, `keyboard` or `action`, and `details.cancel()` rejects it. |
| `onValueCommitted` | `(value, details) => void` |  | When an interaction ends. |
| `aspectRatio` | `number` |  | Width over height the crop keeps. |
| `minSize` | `number` | `16` | `SelectionCropper.Root` only. Shortest side of the selection, in media pixels. |
| `minZoom` / `maxZoom` | `number` | `1` / `4` | Zoom limits. |
| `disabled` | `boolean` | `false` | Ignores input and leaves the tab order. |
| `readOnly` | `boolean` | `false` | The crop cannot change. A selection can still be zoomed and panned. |
| `getAnnouncement` | `({ value, zoom, reason }) => string` | English | The status announced after a change. |

`Viewport` also takes `wheelZoom`, on by default. Turn it off to let the wheel scroll the page.

## State and actions

`useCropper()` returns `{ state, actions }`. `state` holds `value`, `zoom`, `mode`, `interaction`, `ready`, `disabled`, `readOnly`, `aspectRatio`, `minZoom` and `maxZoom`. `actions` holds `setValue`, `setZoom`, `rotate`, `flip`, `reset`, `getBlob` and `getCanvas`.

A custom zoom slider passes `commit: false` to `setZoom` while it is dragged and leaves it out on release, so `onValueCommitted` runs once.

## Export

`actions.getBlob(options)` draws the current crop. The options are `type`, `quality`, `maxSize` (scales down, never up) and `round` (transparent corners). `getCroppedBlob(source, crop, options)` and `getCroppedCanvas` do the same outside a cropper.

## Styling

Every part takes `className` and `style`, as values or functions of its state, and `render`. Parts carry `data-mode`, `data-interaction`, `data-dragging`, `data-pinching`, `data-ready`, `data-disabled` and `data-readonly`. The root adds `data-rotation`, `data-flip-x` and `data-flip-y`, and handles add `data-position`.

Give the viewport a size. Its padding insets the frame and the workspace.

## Keyboard

With the viewport focused:

| Key | Action |
| --- | --- |
| Arrows | Move the image under a frame, or the selection. Shift moves in fine steps. |
| Alt + arrows | Resize a selection. |
| `+` / `-` | Zoom. |
| `R` / Shift + `R` | Rotate clockwise or counterclockwise. |
| `H` / `V` | Flip horizontally or vertically. |
