/** Draws a crop to a canvas. Safe to import on the server; needs a DOM when called. */

import { getOrientedSize, getOutputSize } from "./core";
import type { CropperCrop, CropperSize } from "./core";

interface CropperOutputOptions {
  /** MIME type of the blob. PNG keeps the transparent corners of a round crop. @default "image/png" */
  type?: string | undefined;
  /** 0 to 1, for lossy types. */
  quality?: number | undefined;
  /** Clips to the ellipse inside the crop, leaving the corners transparent. */
  round?: boolean | undefined;
  /** Scales the result down to fit; never up. */
  maxSize?: Partial<CropperSize> | undefined;
}

/** What a crop can be drawn from: an `img`, `video`, `canvas` or `ImageBitmap`. */
type CropperSource =
  | HTMLImageElement
  | HTMLVideoElement
  | HTMLCanvasElement
  | ImageBitmap;

const getSourceSize = (source: CropperSource): CropperSize => {
  if ("naturalWidth" in source) {
    return { height: source.naturalHeight, width: source.naturalWidth };
  }

  if ("videoWidth" in source) {
    return { height: source.videoHeight, width: source.videoWidth };
  }

  return { height: source.height, width: source.width };
};

/** The crop at the media's own resolution, scaled down to `maxSize`. A video gives its frame. */
const getCroppedCanvas = (
  source: CropperSource,
  crop: CropperCrop,
  { round = false, maxSize }: CropperOutputOptions = {}
): HTMLCanvasElement => {
  const media = getSourceSize(source);
  const bounds = getOrientedSize(media, crop.rotation);
  const size = getOutputSize(crop, maxSize);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;

  const context = canvas.getContext("2d");

  if (context === null) {
    throw new Error("Cropper: this browser could not create a 2D canvas.");
  }

  if (round) {
    context.beginPath();
    context.ellipse(
      size.width / 2,
      size.height / 2,
      size.width / 2,
      size.height / 2,
      0,
      0,
      Math.PI * 2
    );
    context.clip();
  }

  // Canvas applies these to a point last to first: mirror, turn, then move under the crop.
  context.scale(size.width / crop.width, size.height / crop.height);
  context.translate(bounds.width / 2 - crop.x, bounds.height / 2 - crop.y);
  context.rotate((crop.rotation * Math.PI) / 180);
  context.scale(crop.flipX ? -1 : 1, crop.flipY ? -1 : 1);
  context.drawImage(
    source,
    -media.width / 2,
    -media.height / 2,
    media.width,
    media.height
  );

  return canvas;
};

const TAINTED =
  'Cropper: the media is cross-origin, so its pixels cannot be read. Serve it with CORS headers and set crossOrigin="anonymous" on it.';

/** `getCroppedCanvas` as a file. */
const getCroppedBlob = async (
  source: CropperSource,
  crop: CropperCrop,
  options: CropperOutputOptions = {}
): Promise<Blob> => {
  const canvas = getCroppedCanvas(source, crop, options);

  // oxlint-disable-next-line promise/avoid-new -- `toBlob` only takes a callback.
  return await new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (blob === null) {
            reject(
              new Error("Cropper: the browser could not encode the crop.")
            );
          } else {
            resolve(blob);
          }
        },
        options.type,
        options.quality
      );
    } catch (error) {
      reject(new Error(TAINTED, { cause: error }));
    }
  });
};

export { getCroppedBlob, getCroppedCanvas };

export type { CropperOutputOptions, CropperSource };
