/** A fixed window the media pans and zooms under. */

import type { CropperBehavior, CropperPinch, CropperLimits } from "./behavior";
import {
  FITTED_VIEW,
  clampFrameCrop,
  fitAspect,
  getDefaultCrop,
  getFrameZoom,
  moveCrop,
  zoomFrameCrop,
} from "./core";
import type { CropperPoint } from "./core";
import type { Scene } from "./scene";

/** `anchor` in CSS pixels from the centre, as `zoomFrameCrop` wants it: in frame sizes. */
const zoomAround = (
  scene: Scene,
  zoom: number,
  anchor: CropperPoint,
  limits: CropperLimits
) =>
  zoomFrameCrop(
    scene.value.crop,
    zoom,
    { x: anchor.x / scene.box.width, y: anchor.y / scene.box.height },
    scene.bounds,
    limits
  );

const pinchFrame = (
  scene: Scene,
  { zoom, origin, delta }: CropperPinch,
  limits: CropperLimits
) => {
  const zoomed = zoomAround(scene, zoom, origin, limits);
  const scale = scene.box.width / zoomed.width;

  return {
    crop: moveCrop(
      zoomed,
      { x: -delta.x / scale, y: -delta.y / scale },
      scene.bounds
    ),
  };
};

const frameBehavior: CropperBehavior = {
  mode: "frame",
  instructions:
    "Use the arrow keys to move the image, plus and minus to zoom, R to rotate, and H or V to flip.",
  zoomsReadOnly: false,
  // A frame without an aspect of its own takes the viewport's shape.
  getAspectRatio: (aspectRatio, viewport) =>
    aspectRatio ?? viewport.width / viewport.height,
  getDefaultCrop: (bounds, aspectRatio, { minZoom }) =>
    getDefaultCrop(bounds, aspectRatio, 1 / Math.max(1, minZoom)),
  clampCrop: (crop, bounds, aspectRatio, limits) =>
    clampFrameCrop(crop, bounds, aspectRatio ?? 1, limits),
  getLayout: ({ viewport, bounds, crop, aspectRatio }) => ({
    camera: {
      scale: fitAspect(viewport, aspectRatio).width / crop.width,
      x: crop.x + crop.width / 2,
      y: crop.y + crop.height / 2,
    },
    view: FITTED_VIEW,
    zoom: getFrameZoom(crop, bounds),
  }),
  zoom: (scene, zoom, anchor, limits) => ({
    crop: zoomAround(scene, zoom, anchor, limits),
  }),
  pinch: pinchFrame,
  startDrag: (scene, _target, { readOnly }) =>
    readOnly
      ? null
      : {
          kind: "pan",
          // The pointer drags the picture, so the crop moves the other way.
          move: ({ x, y }) => ({
            crop: moveCrop(
              scene.value.crop,
              { x: -x / scene.camera.scale, y: -y / scene.camera.scale },
              scene.bounds
            ),
          }),
        },
  // The arrows move the picture too.
  nudge: (scene, { x, y }) =>
    moveCrop(scene.value.crop, { x: -x, y: -y }, scene.bounds),
  reveal: () => null,
};

export { frameBehavior };
