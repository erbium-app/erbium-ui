# Cropper: what is left

The cropper shipped in `feat(cropper): add an image and video cropper`. The research and design proposal this file held is in that commit.

- Primitive: `packages/react/src/cropper`
- Styled component: `packages/ui/src/components/cropper.tsx`
- Examples: `packages/showcase/src/cropper`
- Docs: `packages/content/components/cropper`, `packages/content/react/cropper.md`

## Check on real devices

- [ ] iOS Safari and Android Chrome: one-finger drag in both kinds of crop, pinch zoom and two-finger pan, no page scroll or zoom while touching the viewport, handles easy to grab, no long-press menu or text selection.
- [ ] The same inside a Dialog, such as the avatar example.
- [ ] Phone photos with EXIF rotation: the saved crop matches what was on screen.
- [ ] Large photos (12 MP and up) on a low-end phone stay smooth.
- [ ] A screen reader reads the instructions and the announcement after a change.

## Video

- [ ] Add a showcase example and docs section for `CropperVideo`, including saving the current frame.
- [ ] Test that a video is measured on `loadedmetadata` and can be exported.

## Tests

- [ ] `pointercancel` and lost pointer capture end a gesture and commit.
- [ ] One finger left after a pinch carries on panning.
- [ ] Pinch in a selection zooms the workspace and leaves the crop alone.
- [ ] `render`, `ref` and state-function `className` and `style` on the parts.
- [ ] A new image source resets an uncontrolled crop.

## Size

- [ ] With its export helpers the primitive is about 7.1 kB min+gzip for `Cropper` and 8.1 kB for `SelectionCropper`, over the 7 kB target. Trim it or accept the size.

## Release

- [ ] `vp run release` before pushing, for the new `@erbium-ui/react/cropper` entry.
