/**
 * Everything on screen, derived from what the root holds. Recomputed on render and again between
 * renders by gestures, so both always agree.
 */

import {
  FITTED_VIEW,
  clampFrameCrop,
  clampSelection,
  clampView,
  fitAspect,
  getDefaultCrop,
  getFrameZoom,
  getOrientedSize,
  getViewCamera,
} from "./core";
import type {
  CropperCamera,
  CropperMode,
  CropperRect,
  CropperSize,
  CropperValue,
  CropperView,
} from "./core";

interface SceneInputs {
  mode: CropperMode;
  media: CropperSize | null;
  viewport: CropperSize | null;
  /** `null` until someone has chosen a crop. */
  value: CropperValue | null;
  /** `null` while the workspace shows the whole media. */
  view: CropperView | null;
  aspectRatio: number | undefined;
  minSize: number;
  minZoom: number;
  maxZoom: number;
}

interface Scene {
  mode: CropperMode;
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

/** The stored value brought inside the media, or the default one. */
const resolveValue = (
  inputs: SceneInputs,
  media: CropperSize,
  aspectRatio: number | undefined
): CropperValue => {
  const { mode, value, minSize, minZoom, maxZoom } = inputs;
  const orientation = value ?? UPRIGHT;
  const bounds = getOrientedSize(media, orientation.rotation);

  if (value === null) {
    return {
      ...UPRIGHT,
      crop: getDefaultCrop(mode, bounds, aspectRatio, { minZoom }),
    };
  }

  const crop =
    mode === "frame"
      ? clampFrameCrop(value.crop, bounds, aspectRatio ?? 1, {
          maxZoom,
          minZoom,
        })
      : clampSelection(value.crop, bounds, { aspectRatio, minSize });

  return { ...value, crop };
};

/** `null` until the media and the viewport have both been measured. */
const getScene = (inputs: SceneInputs): Scene | null => {
  const { mode, media, viewport, minZoom, maxZoom } = inputs;

  if (media === null || viewport === null) {
    return null;
  }

  // A frame without an aspect of its own takes the viewport's shape.
  const aspectRatio =
    inputs.aspectRatio ??
    (mode === "frame" ? viewport.width / viewport.height : undefined);

  const value = resolveValue(inputs, media, aspectRatio);
  const bounds = getOrientedSize(media, value.rotation);

  const view =
    mode === "frame"
      ? FITTED_VIEW
      : clampView(
          inputs.view ?? { ...FITTED_VIEW, zoom: Math.max(1, minZoom) },
          viewport,
          bounds,
          { maxZoom, minZoom }
        );

  const camera: CropperCamera =
    mode === "frame"
      ? {
          scale: fitAspect(viewport, aspectRatio).width / value.crop.width,
          x: value.crop.x + value.crop.width / 2,
          y: value.crop.y + value.crop.height / 2,
        }
      : getViewCamera(view, viewport, bounds);

  return {
    aspectRatio,
    bounds,
    camera,
    media,
    mode,
    value,
    view,
    viewport,
    box: {
      height: value.crop.height * camera.scale,
      width: value.crop.width * camera.scale,
      x: (value.crop.x - camera.x) * camera.scale,
      y: (value.crop.y - camera.y) * camera.scale,
    },
    zoom: mode === "frame" ? getFrameZoom(value.crop, bounds) : view.zoom,
  };
};

export { getScene };

export type { Scene, SceneInputs };
