/**
 * Everything on screen, derived from what the root holds. Recomputed on render and again between
 * renders by gestures, so both always agree.
 */

import type { CropperBehavior, CropperLimits } from "./behavior";
import { getOrientedSize } from "./core";
import type {
  CropperCamera,
  CropperRect,
  CropperSize,
  CropperValue,
  CropperView,
} from "./core";

interface SceneInputs {
  behavior: CropperBehavior;
  limits: CropperLimits;
  media: CropperSize | null;
  viewport: CropperSize | null;
  /** `null` until someone has chosen a crop. */
  value: CropperValue | null;
  /** `null` while the workspace shows the whole media. */
  view: CropperView | null;
  aspectRatio: number | undefined;
}

interface Scene {
  media: CropperSize;
  viewport: CropperSize;
  /** The media after its quarter turns. */
  bounds: CropperSize;
  /** The value, brought inside the media and the limits. */
  value: CropperValue;
  /** The aspect the crop is held to, if any. */
  aspectRatio: number | undefined;
  view: CropperView;
  camera: CropperCamera;
  /** The crop on screen, its top-left measured from the viewport's centre. */
  box: CropperRect;
  zoom: number;
}

const UPRIGHT = { flipX: false, flipY: false, rotation: 0 } as const;

/** `null` until the media and the viewport have both been measured. */
const getScene = ({
  behavior,
  limits,
  media,
  viewport,
  value,
  view,
  ...inputs
}: SceneInputs): Scene | null => {
  if (media === null || viewport === null) {
    return null;
  }

  const aspectRatio = behavior.getAspectRatio(inputs.aspectRatio, viewport);
  const orientation = value ?? UPRIGHT;
  const bounds = getOrientedSize(media, orientation.rotation);

  // The stored crop brought inside the media, or the default one.
  const crop =
    value === null
      ? behavior.getDefaultCrop(bounds, aspectRatio, limits)
      : behavior.clampCrop(value.crop, bounds, aspectRatio, limits);

  const layout = behavior.getLayout(
    { aspectRatio, bounds, crop, view, viewport },
    limits
  );

  return {
    ...layout,
    aspectRatio,
    bounds,
    box: {
      height: crop.height * layout.camera.scale,
      width: crop.width * layout.camera.scale,
      x: (crop.x - layout.camera.x) * layout.camera.scale,
      y: (crop.y - layout.camera.y) * layout.camera.scale,
    },
    media,
    value: { ...orientation, crop },
    viewport,
  };
};

export { getScene };

export type { Scene, SceneInputs };
