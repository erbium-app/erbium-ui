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
  SelectionCropperRoot,
} from "./parts";

/**
 * Crops to a fixed window the media pans and zooms under, such as an avatar or a cover. `Root`
 * holds the value and `Viewport` takes input; `Image` or `Video` is the media and `Frame` the
 * window. `Rotate`, `Flip` and `Reset` are ready-made buttons.
 */
const Cropper = {
  Description: CropperDescription,
  Flip: CropperFlip,
  Frame: CropperFrame,
  Image: CropperImage,
  Reset: CropperReset,
  Root: CropperRoot,
  Rotate: CropperRotate,
  Video: CropperVideo,
  Viewport: CropperViewport,
};

/** Crops to a box that is moved and resized over the media. Shares its other parts with `Cropper`. */
const SelectionCropper = {
  Description: CropperDescription,
  Flip: CropperFlip,
  Handle: CropperHandle,
  Handles: CropperHandles,
  Image: CropperImage,
  Reset: CropperReset,
  Root: SelectionCropperRoot,
  Rotate: CropperRotate,
  Selection: CropperSelection,
  Video: CropperVideo,
  Viewport: CropperViewport,
};

export { Cropper, SelectionCropper };

export { useCropper } from "./controller";
