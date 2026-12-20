/**
 * The cropper's geometry. Pure and server-safe: no DOM, no React.
 *
 * A crop is a rectangle in the pixels of the *oriented* media: mirrored by `flipX`/`flipY`, then
 * turned clockwise by `rotation`. That keeps it independent of the size the cropper is shown at.
 */

type CropperRotation = 0 | 90 | 180 | 270;

interface CropperSize {
  width: number;
  height: number;
}

interface CropperPoint {
  x: number;
  y: number;
}

interface CropperRect extends CropperPoint, CropperSize {}

interface CropperOrientation {
  rotation: CropperRotation;
  flipX: boolean;
  flipY: boolean;
}

/** What is cropped and how the media is turned. */
interface CropperValue extends CropperOrientation {
  crop: CropperRect;
}

/** A value flattened into what drawing it needs. */
interface CropperCrop extends CropperRect, CropperOrientation {}

/**
 * Which kind of crop the rendered overlay asks for: a fixed window with the media moving under it,
 * or a box that is moved and resized over the media.
 */
type CropperMode = "frame" | "selection";

type CropperHandlePosition = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

/** The part of the media the viewport looks at: the oriented point at its centre, and the scale. */
interface CropperCamera extends CropperPoint {
  /** CSS pixels per media pixel. */
  scale: number;
}

/** How far a selection workspace is zoomed and where it looks, independent of its size. */
interface CropperView {
  /** Magnification over the whole media fitting the viewport. */
  zoom: number;
  /** The centre of the viewport, as a fraction of the oriented media. */
  centerX: number;
  centerY: number;
}

interface CropperZoomLimits {
  minZoom: number;
  maxZoom: number;
}

interface CropperCropLimits {
  /** Width over height the crop keeps. Free when omitted. */
  aspectRatio?: number | undefined;
  /** Shortest side of the crop, in media pixels. */
  minSize?: number | undefined;
}

const HANDLE_POSITIONS: readonly CropperHandlePosition[] = [
  "nw",
  "n",
  "ne",
  "e",
  "se",
  "s",
  "sw",
  "w",
];

const DEFAULT_MIN_SIZE = 16;

/** The share of the media a new selection covers. */
const DEFAULT_SELECTION = 0.8;

const FITTED_VIEW: CropperView = { centerX: 0.5, centerY: 0.5, zoom: 1 };

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const getOrientedSize = (
  media: CropperSize,
  rotation: CropperRotation
): CropperSize =>
  rotation === 90 || rotation === 270
    ? { height: media.width, width: media.height }
    : { height: media.height, width: media.width };

/** The largest size with `aspectRatio` that fits inside `bounds`; `bounds` itself without one. */
const fitAspect = (
  bounds: CropperSize,
  aspectRatio: number | undefined
): CropperSize => {
  if (aspectRatio === undefined) {
    return { height: bounds.height, width: bounds.width };
  }

  const width = Math.min(bounds.width, bounds.height * aspectRatio);

  return { height: width / aspectRatio, width };
};

/** A rect of `size` around `center`, moved as little as it takes to stay inside `bounds`. */
const placeRect = (
  center: CropperPoint,
  size: CropperSize,
  bounds: CropperSize
): CropperRect => ({
  height: size.height,
  width: size.width,
  x: clamp(
    center.x - size.width / 2,
    0,
    Math.max(0, bounds.width - size.width)
  ),
  y: clamp(
    center.y - size.height / 2,
    0,
    Math.max(0, bounds.height - size.height)
  ),
});

const getCenter = (rect: CropperRect): CropperPoint => ({
  x: rect.x + rect.width / 2,
  y: rect.y + rect.height / 2,
});

const moveCrop = (
  crop: CropperRect,
  delta: CropperPoint,
  bounds: CropperSize
): CropperRect => ({
  height: crop.height,
  width: crop.width,
  x: clamp(crop.x + delta.x, 0, Math.max(0, bounds.width - crop.width)),
  y: clamp(crop.y + delta.y, 0, Math.max(0, bounds.height - crop.height)),
});

/** Brings any rect inside the media at the locked aspect and no smaller than the minimum. */
const clampSelection = (
  crop: CropperRect,
  bounds: CropperSize,
  { aspectRatio, minSize = DEFAULT_MIN_SIZE }: CropperCropLimits
): CropperRect => {
  const minWidth = Math.min(minSize, bounds.width);
  const minHeight = Math.min(minSize, bounds.height);
  let size: CropperSize;

  if (aspectRatio === undefined) {
    size = {
      height: clamp(crop.height, minHeight, bounds.height),
      width: clamp(crop.width, minWidth, bounds.width),
    };
  } else {
    const largest = fitAspect(bounds, aspectRatio);

    const width = clamp(
      fitAspect(crop, aspectRatio).width,
      Math.min(Math.max(minWidth, minHeight * aspectRatio), largest.width),
      largest.width
    );

    size = { height: width / aspectRatio, width };
  }

  return placeRect(getCenter(crop), size, bounds);
};

/** A frame crop's zoom: how much tighter it is than the largest crop of its aspect. */
const getFrameZoom = (crop: CropperRect, bounds: CropperSize) =>
  crop.width > 0
    ? fitAspect(bounds, crop.width / crop.height).width / crop.width
    : 1;

const getFrameWidths = (
  bounds: CropperSize,
  aspectRatio: number,
  { minZoom, maxZoom }: CropperZoomLimits
) => {
  const base = fitAspect(bounds, aspectRatio).width;
  // A frame is always filled, so it never zooms out past the largest crop.
  const lowest = Math.max(1, minZoom);

  return { max: base / lowest, min: base / Math.max(lowest, maxZoom) };
};

const clampFrameCrop = (
  crop: CropperRect,
  bounds: CropperSize,
  aspectRatio: number,
  limits: CropperZoomLimits
): CropperRect => {
  const widths = getFrameWidths(bounds, aspectRatio, limits);

  const width = clamp(
    fitAspect(crop, aspectRatio).width,
    widths.min,
    widths.max
  );

  return placeRect(
    getCenter(crop),
    { height: width / aspectRatio, width },
    bounds
  );
};

/**
 * Zooms a frame crop while the media point under `anchor` stays put. The anchor is measured from
 * the frame's centre in frame sizes: `-0.5` is its left or top edge, `0.5` its right or bottom.
 */
const zoomFrameCrop = (
  crop: CropperRect,
  zoom: number,
  anchor: CropperPoint,
  bounds: CropperSize,
  limits: CropperZoomLimits
): CropperRect => {
  const aspectRatio = crop.width / crop.height;
  const widths = getFrameWidths(bounds, aspectRatio, limits);
  const base = fitAspect(bounds, aspectRatio).width;
  const width = clamp(base / zoom, widths.min, widths.max);
  const height = width / aspectRatio;
  const center = getCenter(crop);

  return placeRect(
    {
      x: center.x + anchor.x * (crop.width - width),
      y: center.y + anchor.y * (crop.height - height),
    },
    { height, width },
    bounds
  );
};

interface ResizeAxis {
  /** -1 drags the start edge, 1 the end edge, 0 neither. */
  direction: -1 | 0 | 1;
  start: number;
  size: number;
  limit: number;
}

/** The room a side has to grow into, from the edge or centre that stays where it is. */
const getRoom = ({ direction, start, size, limit }: ResizeAxis) => {
  if (direction === 1) {
    return limit - start;
  }

  if (direction === -1) {
    return start + size;
  }

  const center = start + size / 2;

  return 2 * Math.min(center, limit - center);
};

const getResizedStart = (
  { direction, start, size }: ResizeAxis,
  next: number
) => {
  if (direction === 1) {
    return start;
  }

  return direction === -1 ? start + size - next : start + size / 2 - next / 2;
};

const getDirection = (
  position: CropperHandlePosition,
  start: string,
  end: string
): -1 | 0 | 1 => {
  if (position.includes(start)) {
    return -1;
  }

  return position.includes(end) ? 1 : 0;
};

/**
 * Drags one handle by `delta` media pixels. The opposite edge or corner stays put and never gets
 * passed; with a locked aspect, an edge handle grows the other side around its centre.
 */
const resizeCrop = (
  crop: CropperRect,
  position: CropperHandlePosition,
  delta: CropperPoint,
  bounds: CropperSize,
  { aspectRatio, minSize = DEFAULT_MIN_SIZE }: CropperCropLimits
): CropperRect => {
  const horizontal: ResizeAxis = {
    direction: getDirection(position, "w", "e"),
    limit: bounds.width,
    size: crop.width,
    start: crop.x,
  };

  const vertical: ResizeAxis = {
    direction: getDirection(position, "n", "s"),
    limit: bounds.height,
    size: crop.height,
    start: crop.y,
  };

  const wanted = {
    height: crop.height + vertical.direction * delta.y,
    width: crop.width + horizontal.direction * delta.x,
  };

  const maxWidth = getRoom(horizontal);
  const maxHeight = getRoom(vertical);
  let size: CropperSize;

  if (aspectRatio === undefined) {
    size = {
      height:
        vertical.direction === 0
          ? crop.height
          : clamp(wanted.height, Math.min(minSize, maxHeight), maxHeight),
      width:
        horizontal.direction === 0
          ? crop.width
          : clamp(wanted.width, Math.min(minSize, maxWidth), maxWidth),
    };
  } else {
    // A corner follows whichever side the pointer moved further.
    const followsWidth =
      vertical.direction === 0 ||
      (horizontal.direction !== 0 &&
        Math.abs(wanted.width - crop.width) >=
          Math.abs(wanted.height - crop.height) * aspectRatio);

    const largest = Math.min(maxWidth, maxHeight * aspectRatio);

    const width = clamp(
      followsWidth ? wanted.width : wanted.height * aspectRatio,
      Math.min(Math.max(minSize, minSize * aspectRatio), largest),
      largest
    );

    size = { height: width / aspectRatio, width };
  }

  return {
    ...size,
    x: getResizedStart(horizontal, size.width),
    y: getResizedStart(vertical, size.height),
  };
};

const QUARTERS = [0, 90, 180, 270] as const;

const turn = (rotation: number): CropperRotation =>
  QUARTERS[((Math.round(rotation / 90) % 4) + 4) % 4] ?? 0;

/**
 * Turns the media a quarter turn as the viewer sees it, carrying the crop along. A free crop keeps
 * covering the same pixels; a locked one keeps its shape.
 */
const rotateValue = (
  value: CropperValue,
  delta: 90 | -90,
  media: CropperSize,
  { lockAspect = false }: { lockAspect?: boolean } = {}
): CropperValue => {
  const before = getOrientedSize(media, value.rotation);
  const rotation = turn(value.rotation + delta);
  const after = getOrientedSize(media, rotation);
  const center = getCenter(value.crop);

  const next =
    delta === 90
      ? { x: before.height - center.y, y: center.x }
      : { x: center.y, y: before.width - center.x };

  const size = lockAspect
    ? value.crop
    : { height: value.crop.width, width: value.crop.height };

  return { ...value, crop: placeRect(next, size, after), rotation };
};

/**
 * Mirrors the media as the viewer sees it. `"x"` swaps left and right even after a quarter turn:
 * mirroring a turned picture is turning the mirrored one the other way.
 */
const flipValue = (
  value: CropperValue,
  axis: "x" | "y",
  media: CropperSize
): CropperValue => {
  const bounds = getOrientedSize(media, value.rotation);
  const { crop } = value;

  return {
    crop:
      axis === "x"
        ? { ...crop, x: bounds.width - crop.x - crop.width }
        : { ...crop, y: bounds.height - crop.y - crop.height },
    flipX: axis === "x" ? !value.flipX : value.flipX,
    flipY: axis === "y" ? !value.flipY : value.flipY,
    rotation: turn(-value.rotation),
  };
};

/** The crop shown before anyone has chosen one. */
const getDefaultCrop = (
  mode: CropperMode,
  bounds: CropperSize,
  aspectRatio: number | undefined,
  { minZoom }: Pick<CropperZoomLimits, "minZoom">
): CropperRect => {
  const share = mode === "frame" ? 1 / Math.max(1, minZoom) : DEFAULT_SELECTION;
  const fitted = fitAspect(bounds, aspectRatio);

  return placeRect(
    { x: bounds.width / 2, y: bounds.height / 2 },
    { height: fitted.height * share, width: fitted.width * share },
    bounds
  );
};

/** The scale at which the whole media fits the viewport. */
const getFitScale = (viewport: CropperSize, bounds: CropperSize) =>
  Math.min(viewport.width / bounds.width, viewport.height / bounds.height);

const getViewCamera = (
  view: CropperView,
  viewport: CropperSize,
  bounds: CropperSize
): CropperCamera => ({
  scale: getFitScale(viewport, bounds) * view.zoom,
  x: view.centerX * bounds.width,
  y: view.centerY * bounds.height,
});

/** Keeps the media covering the viewport, or centred on an axis it does not fill. */
const clampView = (
  view: CropperView,
  viewport: CropperSize,
  bounds: CropperSize,
  { minZoom, maxZoom }: CropperZoomLimits
): CropperView => {
  const zoom = clamp(view.zoom, minZoom, maxZoom);
  const scale = getFitScale(viewport, bounds) * zoom;

  const center = (value: number, visible: number) =>
    visible >= 1 ? 0.5 : clamp(value, visible / 2, 1 - visible / 2);

  return {
    centerX: center(view.centerX, viewport.width / (scale * bounds.width)),
    centerY: center(view.centerY, viewport.height / (scale * bounds.height)),
    zoom,
  };
};

/** Zooms a workspace while the point under `anchor`, in CSS pixels from its centre, stays put. */
const zoomView = (
  view: CropperView,
  zoom: number,
  anchor: CropperPoint,
  viewport: CropperSize,
  bounds: CropperSize,
  limits: CropperZoomLimits
): CropperView => {
  const before = getViewCamera(view, viewport, bounds);
  const nextZoom = clamp(zoom, limits.minZoom, limits.maxZoom);
  const scale = getFitScale(viewport, bounds) * nextZoom;
  const shift = 1 / before.scale - 1 / scale;

  return clampView(
    {
      centerX: (before.x + anchor.x * shift) / bounds.width,
      centerY: (before.y + anchor.y * shift) / bounds.height,
      zoom: nextZoom,
    },
    viewport,
    bounds,
    limits
  );
};

/** Drags a workspace by `delta` CSS pixels. */
const panView = (
  view: CropperView,
  delta: CropperPoint,
  viewport: CropperSize,
  bounds: CropperSize,
  limits: CropperZoomLimits
): CropperView => {
  const { scale } = getViewCamera(view, viewport, bounds);

  return clampView(
    {
      centerX: view.centerX - delta.x / (scale * bounds.width),
      centerY: view.centerY - delta.y / (scale * bounds.height),
      zoom: view.zoom,
    },
    viewport,
    bounds,
    limits
  );
};

/** Moves a view centre along one axis just far enough to see the span from `start`. */
const revealSpan = (
  center: number,
  visible: number,
  start: number,
  size: number
) =>
  size >= visible
    ? clamp(center, start + visible / 2, start + size - visible / 2)
    : clamp(center, start + size - visible / 2, start + visible / 2);

/** Pans a zoomed workspace as little as it takes to bring `rect` back into sight. */
const revealRect = (
  view: CropperView,
  rect: CropperRect,
  viewport: CropperSize,
  bounds: CropperSize,
  limits: CropperZoomLimits
): CropperView => {
  const camera = getViewCamera(view, viewport, bounds);

  return clampView(
    {
      centerX:
        revealSpan(
          camera.x,
          viewport.width / camera.scale,
          rect.x,
          rect.width
        ) / bounds.width,
      centerY:
        revealSpan(
          camera.y,
          viewport.height / camera.scale,
          rect.y,
          rect.height
        ) / bounds.height,
      zoom: view.zoom,
    },
    viewport,
    bounds,
    limits
  );
};

/** The output canvas for a crop: natural resolution, scaled down to `maxSize` but never up. */
const getOutputSize = (
  crop: CropperSize,
  maxSize: Partial<CropperSize> = {}
) => {
  const scale = Math.min(
    1,
    (maxSize.width ?? Number.POSITIVE_INFINITY) / crop.width,
    (maxSize.height ?? Number.POSITIVE_INFINITY) / crop.height
  );

  return {
    height: Math.max(1, Math.round(crop.height * scale)),
    width: Math.max(1, Math.round(crop.width * scale)),
  };
};

export {
  DEFAULT_MIN_SIZE,
  FITTED_VIEW,
  HANDLE_POSITIONS,
  clamp,
  clampFrameCrop,
  clampSelection,
  clampView,
  fitAspect,
  flipValue,
  getCenter,
  getDefaultCrop,
  getFitScale,
  getFrameZoom,
  getOrientedSize,
  getOutputSize,
  getViewCamera,
  moveCrop,
  panView,
  placeRect,
  resizeCrop,
  revealRect,
  rotateValue,
  zoomFrameCrop,
  zoomView,
};

export type {
  CropperCamera,
  CropperCrop,
  CropperCropLimits,
  CropperHandlePosition,
  CropperMode,
  CropperOrientation,
  CropperPoint,
  CropperRect,
  CropperRotation,
  CropperSize,
  CropperValue,
  CropperView,
  CropperZoomLimits,
};
