/** A box that is moved and resized over the media, in a workspace that zooms and pans. */

import type { CropperBehavior, CropperDrag, CropperLimits } from "./behavior";
import {
  FITTED_VIEW,
  HANDLE_POSITIONS,
  clampSelection,
  clampView,
  getDefaultCrop,
  getViewCamera,
  moveCrop,
  panView,
  resizeCrop,
  revealRect,
  zoomView,
} from "./core";
import type { Scene } from "./scene";

/** The share of the media a new selection covers. */
const DEFAULT_SELECTION = 0.8;

const resize = (
  scene: Scene,
  position: Parameters<typeof resizeCrop>[1],
  delta: Parameters<typeof resizeCrop>[2],
  { minSize }: CropperLimits
) =>
  resizeCrop(scene.value.crop, position, delta, scene.bounds, {
    aspectRatio: scene.aspectRatio,
    minSize,
  });

/** A handle resizes, the box moves, and anywhere else pans the workspace. */
const startDrag = (
  scene: Scene,
  target: Element,
  { limits, readOnly }: { limits: CropperLimits; readOnly: boolean }
): CropperDrag => {
  const toMedia = ({ x, y }: { x: number; y: number }) => ({
    x: x / scene.camera.scale,
    y: y / scene.camera.scale,
  });

  if (!readOnly) {
    const handle = HANDLE_POSITIONS.find(
      (position) =>
        target.closest(`[data-cropper-handle="${position}"]`) !== null
    );

    if (handle !== undefined) {
      return {
        kind: "resize",
        move: (delta) => ({
          crop: resize(scene, handle, toMedia(delta), limits),
        }),
      };
    }

    if (target.closest("[data-cropper-selection]") !== null) {
      return {
        kind: "move",
        move: (delta) => ({
          crop: moveCrop(scene.value.crop, toMedia(delta), scene.bounds),
        }),
      };
    }
  }

  return {
    kind: "pan",
    move: (delta) => ({
      view: panView(scene.view, delta, scene.viewport, scene.bounds, limits),
    }),
  };
};

const selectionBehavior: CropperBehavior = {
  mode: "selection",
  instructions:
    "Use the arrow keys to move the crop, Alt with the arrow keys to resize it, plus and minus to zoom, R to rotate, and H or V to flip.",
  zoomsReadOnly: true,
  getAspectRatio: (aspectRatio) => aspectRatio,
  getDefaultCrop: (bounds, aspectRatio) =>
    getDefaultCrop(bounds, aspectRatio, DEFAULT_SELECTION),
  clampCrop: (crop, bounds, aspectRatio, { minSize }) =>
    clampSelection(crop, bounds, { aspectRatio, minSize }),
  getLayout: ({ viewport, bounds, view }, limits) => {
    const clamped = clampView(
      view ?? { ...FITTED_VIEW, zoom: Math.max(1, limits.minZoom) },
      viewport,
      bounds,
      limits
    );

    return {
      camera: getViewCamera(clamped, viewport, bounds),
      view: clamped,
      zoom: clamped.zoom,
    };
  },
  zoom: (scene, zoom, anchor, limits) => ({
    view: zoomView(
      scene.view,
      zoom,
      anchor,
      scene.viewport,
      scene.bounds,
      limits
    ),
  }),
  pinch: (scene, { zoom, origin, delta }, limits) => {
    const { view, viewport, bounds } = scene;
    const zoomed = zoomView(view, zoom, origin, viewport, bounds, limits);

    return { view: panView(zoomed, delta, viewport, bounds, limits) };
  },
  nudge: (scene, delta, resizes, limits) =>
    resizes
      ? resize(scene, "se", delta, limits)
      : moveCrop(scene.value.crop, delta, scene.bounds),
  reveal: (scene, limits) =>
    revealRect(
      scene.view,
      scene.value.crop,
      scene.viewport,
      scene.bounds,
      limits
    ),
  startDrag,
};

export { selectionBehavior };
