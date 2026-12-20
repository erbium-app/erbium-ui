import {
  CropperDescription,
  CropperFlip,
  CropperFrame,
  CropperHandle,
  CropperHandles,
  CropperImage,
  CropperReset,
  CropperRoot,
  CropperRotate,
  CropperSelection,
  CropperVideo,
  CropperViewport,
} from "./parts";

/**
 * Crops an image or a video frame. `Root` holds the value and `Viewport` takes input; `Image` or
 * `Video` is the media. `Frame` makes a fixed window the media moves under, `Selection` a box that
 * is resized. `Rotate`, `Flip` and `Reset` are ready-made buttons.
 */
const Cropper = {
  Description: CropperDescription,
  Flip: CropperFlip,
  Frame: CropperFrame,
  Handle: CropperHandle,
  Handles: CropperHandles,
  Image: CropperImage,
  Reset: CropperReset,
  Root: CropperRoot,
  Rotate: CropperRotate,
  Selection: CropperSelection,
  Video: CropperVideo,
  Viewport: CropperViewport,
};

export { Cropper };

export { useCropper } from "./controller";
