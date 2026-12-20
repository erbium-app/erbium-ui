// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";

import {
  clampFrameCrop,
  clampSelection,
  clampView,
  flipValue,
  getDefaultCrop,
  getOutputSize,
  getViewCamera,
  HANDLE_POSITIONS,
  resizeCrop,
  revealRect,
  rotateValue,
  zoomFrameCrop,
  zoomView,
} from "./core";
import type { CropperPoint, CropperRect, CropperValue } from "./core";

const media = { height: 600, width: 1000 };
const limits = { maxZoom: 4, minZoom: 1 };

const value: CropperValue = {
  crop: { height: 200, width: 300, x: 100, y: 50 },
  flipX: false,
  flipY: false,
  rotation: 0,
};

/** Where an oriented point came from in the source, as the drawing transforms define it. */
const toSource = (
  point: CropperPoint,
  { rotation, flipX, flipY }: CropperValue
) => {
  const quarters = rotation / 90;
  const turned = quarters % 2 === 1;
  const width = turned ? media.height : media.width;
  const height = turned ? media.width : media.height;
  let x = point.x - width / 2;
  let y = point.y - height / 2;

  for (let quarter = 0; quarter < quarters; quarter += 1) {
    [x, y] = [y, -x];
  }

  return {
    x: (flipX ? -x : x) + media.width / 2,
    y: (flipY ? -y : y) + media.height / 2,
  };
};

const corners = ({ x, y, width, height }: CropperRect) => [
  { x, y },
  { x: x + width, y },
  { x, y: y + height },
  { x: x + width, y: y + height },
];

/** The source pixels a value covers, whatever its orientation. */
const covered = (next: CropperValue) =>
  corners(next.crop)
    .map((corner) => toSource(corner, next))
    .map(({ x, y }) => `${x},${y}`)
    .toSorted();

const inside = (rect: CropperRect) =>
  rect.x >= -1e-9 &&
  rect.y >= -1e-9 &&
  rect.x + rect.width <= media.width + 1e-9 &&
  rect.y + rect.height <= media.height + 1e-9;

describe("orientation", () => {
  const orientations = ([0, 90, 180, 270] as const).flatMap((rotation) =>
    [false, true].flatMap((flipX) =>
      [false, true].map((flipY) => ({ flipX, flipY, rotation }))
    )
  );

  it("keeps a free crop on the same pixels through every turn and mirror", () => {
    for (const orientation of orientations) {
      const turned = orientation.rotation % 180 !== 0;

      const start = {
        ...orientation,
        crop: turned ? { height: 300, width: 200, x: 50, y: 100 } : value.crop,
      };

      const before = covered(start);

      expect(covered(rotateValue(start, 90, media))).toStrictEqual(before);
      expect(covered(rotateValue(start, -90, media))).toStrictEqual(before);
      expect(covered(flipValue(start, "x", media))).toStrictEqual(before);
      expect(covered(flipValue(start, "y", media))).toStrictEqual(before);
    }
  });

  it("mirrors what is on screen, not the source, after a quarter turn", () => {
    const turned = rotateValue(value, 90, media);

    expect(flipValue(turned, "x", media)).toMatchObject({
      crop: { x: 600 - turned.crop.x - turned.crop.width, y: turned.crop.y },
      flipX: true,
      rotation: 270,
    });
  });

  it("keeps a locked crop's shape when turning", () => {
    const next = rotateValue(value, 90, media, { lockAspect: true });

    expect(next.crop).toMatchObject({ height: 200, width: 300 });
  });
});

describe("frame", () => {
  it("fills the largest crop of its aspect by default", () => {
    expect(getDefaultCrop("frame", media, 1, limits)).toStrictEqual({
      height: 600,
      width: 600,
      x: 200,
      y: 0,
    });
  });

  it("never zooms out past the media or in past the limit", () => {
    const wide = clampFrameCrop(
      { height: 5000, width: 5000, x: 0, y: 0 },
      media,
      1,
      limits
    );

    const tight = clampFrameCrop(
      { height: 1, width: 1, x: 500, y: 300 },
      media,
      1,
      limits
    );

    expect(wide.width).toBe(600);
    expect(tight.width).toBe(150);
  });

  it("holds the point under the anchor while zooming", () => {
    const crop = { height: 400, width: 400, x: 300, y: 100 };
    const anchor = { x: 0.25, y: -0.25 };
    const zoomed = zoomFrameCrop(crop, 2.4, anchor, media, limits);

    const under = (rect: CropperRect) => ({
      x: rect.x + (0.5 + anchor.x) * rect.width,
      y: rect.y + (0.5 + anchor.y) * rect.height,
    });

    expect(zoomed.width).toBe(250);
    expect(under(zoomed)).toStrictEqual(under(crop));
  });
});

describe("selection", () => {
  const crop = { height: 200, width: 200, x: 400, y: 200 };

  it("covers most of the media by default", () => {
    expect(getDefaultCrop("selection", media, undefined, limits)).toStrictEqual(
      { height: 480, width: 800, x: 100, y: 60 }
    );
  });

  it.each([undefined, 2])(
    "stays inside the media and above the minimum from every handle (aspect %s)",
    (aspectRatio) => {
      const start = aspectRatio === undefined ? crop : { ...crop, height: 100 };

      for (const handle of HANDLE_POSITIONS) {
        for (const amount of [-5000, -37, 41, 5000]) {
          const next = resizeCrop(
            start,
            handle,
            { x: amount, y: amount },
            media,
            { aspectRatio, minSize: 40 }
          );

          expect(inside(next)).toBeTruthy();
          expect(Math.min(next.width, next.height)).toBeGreaterThanOrEqual(40);

          // A free crop may be any shape.
          expect(next.width / next.height).toBeCloseTo(
            aspectRatio ?? next.width / next.height
          );
        }
      }
    }
  );

  it("anchors the opposite corner", () => {
    const next = resizeCrop(crop, "nw", { x: -50, y: -20 }, media, {});

    expect(next).toStrictEqual({ height: 220, width: 250, x: 350, y: 180 });
  });

  it("grows the other side around its centre from a locked edge", () => {
    const next = resizeCrop(crop, "e", { x: 100, y: 0 }, media, {
      aspectRatio: 1,
    });

    expect(next).toStrictEqual({ height: 300, width: 300, x: 400, y: 150 });
  });

  it("reshapes around its centre when the aspect changes", () => {
    expect(clampSelection(crop, media, { aspectRatio: 2 })).toStrictEqual({
      height: 100,
      width: 200,
      x: 400,
      y: 250,
    });
  });
});

describe("workspace view", () => {
  const viewport = { height: 300, width: 500 };
  const fitted = { centerX: 0.5, centerY: 0.5, zoom: 1 };

  it("cannot look past the media", () => {
    expect(
      clampView({ centerX: 0, centerY: 1, zoom: 2 }, viewport, media, limits)
    ).toStrictEqual({ centerX: 0.25, centerY: 0.75, zoom: 2 });
  });

  it("holds the point under the anchor while zooming", () => {
    const anchor = { x: 100, y: -50 };
    const zoomed = zoomView(fitted, 2, anchor, viewport, media, limits);

    const under = (view: typeof fitted) => {
      const camera = getViewCamera(view, viewport, media);

      return {
        x: camera.x + anchor.x / camera.scale,
        y: camera.y + anchor.y / camera.scale,
      };
    };

    expect(under(zoomed)).toStrictEqual(under(fitted));
  });

  it("pans just far enough to show a rect", () => {
    const next = revealRect(
      { centerX: 0.25, centerY: 0.5, zoom: 2 },
      { height: 100, width: 100, x: 700, y: 250 },
      viewport,
      media,
      limits
    );

    expect(next.centerX).toBeCloseTo(0.55);
  });
});

describe("output size", () => {
  it("scales down to the limit and never up", () => {
    expect(
      getOutputSize({ height: 500, width: 1000 }, { width: 400 })
    ).toStrictEqual({ height: 200, width: 400 });
    expect(
      getOutputSize({ height: 50, width: 100 }, { width: 400 })
    ).toStrictEqual({ height: 50, width: 100 });
  });
});
