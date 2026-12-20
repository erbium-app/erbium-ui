/**
 * What differs between the two kinds of crop. Each root hands one of these to the shared state and
 * input handling, so nothing there has to ask which kind it is.
 */

import type {
  CropperCamera,
  CropperMode,
  CropperPoint,
  CropperRect,
  CropperSize,
  CropperView,
  CropperZoomLimits,
} from "./core";
import type { Scene } from "./scene";

interface CropperLimits extends CropperZoomLimits {
  /** Shortest side of a selection, in media pixels. */
  minSize: number;
}

/** What input asks to change: the crop, or how the workspace looks at it. */
type CropperPatch =
  | { crop: CropperRect; view?: never }
  | { view: CropperView; crop?: never };

interface CropperDrag {
  kind: "pan" | "move" | "resize";
  /** The change for a pointer `delta` CSS pixels from where it went down. */
  move: (delta: CropperPoint) => CropperPatch;
}

interface CropperPinch {
  /** The zoom the fingers ask for. */
  zoom: number;
  /** Where they met, from the viewport's centre. */
  origin: CropperPoint;
  /** How far their midpoint has moved since. */
  delta: CropperPoint;
}

interface CropperLayoutInputs {
  viewport: CropperSize;
  /** The media after its quarter turns. */
  bounds: CropperSize;
  crop: CropperRect;
  aspectRatio: number | undefined;
  /** `null` while the workspace shows the whole media. */
  view: CropperView | null;
}

interface CropperLayout {
  view: CropperView;
  camera: CropperCamera;
  zoom: number;
}

interface CropperBehavior {
  mode: CropperMode;
  /** Read to screen readers with the viewport. */
  instructions: string;
  /** Zooming moves only the workspace, so it still works on a read-only crop. */
  zoomsReadOnly: boolean;
  /** The aspect the crop is held to, if any. */
  getAspectRatio: (
    aspectRatio: number | undefined,
    viewport: CropperSize
  ) => number | undefined;
  getDefaultCrop: (
    bounds: CropperSize,
    aspectRatio: number | undefined,
    limits: CropperLimits
  ) => CropperRect;
  clampCrop: (
    crop: CropperRect,
    bounds: CropperSize,
    aspectRatio: number | undefined,
    limits: CropperLimits
  ) => CropperRect;
  getLayout: (
    inputs: CropperLayoutInputs,
    limits: CropperLimits
  ) => CropperLayout;
  /** `anchor` is measured from the viewport's centre. */
  zoom: (
    scene: Scene,
    zoom: number,
    anchor: CropperPoint,
    limits: CropperLimits
  ) => CropperPatch;
  pinch: (
    scene: Scene,
    pinch: CropperPinch,
    limits: CropperLimits
  ) => CropperPatch;
  /** What one pointer landing on `target` starts. */
  startDrag: (
    scene: Scene,
    target: Element,
    options: { limits: CropperLimits; readOnly: boolean }
  ) => CropperDrag | null;
  /** The crop after an arrow key; `delta` is in media pixels. */
  nudge: (
    scene: Scene,
    delta: CropperPoint,
    resize: boolean,
    limits: CropperLimits
  ) => CropperRect;
  /** The view that brings a moved crop back into sight, if there is a view to move. */
  reveal: (scene: Scene, limits: CropperLimits) => CropperView | null;
}

export type {
  CropperBehavior,
  CropperDrag,
  CropperLayout,
  CropperLayoutInputs,
  CropperLimits,
  CropperPatch,
  CropperPinch,
};
