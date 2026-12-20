import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import type { CropperCrop } from "./core";
import { getCroppedBlob, getCroppedCanvas } from "./output";

const crop: CropperCrop = {
  flipX: true,
  flipY: false,
  height: 200,
  rotation: 90,
  width: 100,
  x: 10,
  y: 20,
};

const image = () => {
  const element = document.createElement("img");
  Object.defineProperties(element, {
    naturalHeight: { value: 600 },
    naturalWidth: { value: 1000 },
  });

  return element;
};

/** Records the drawing calls in order. */
const recordContext = () => {
  const calls: unknown[][] = [];

  const context = Object.fromEntries(
    [
      "beginPath",
      "clip",
      "drawImage",
      "ellipse",
      "rotate",
      "scale",
      "translate",
    ].map((name) => [name, (...args: unknown[]) => calls.push([name, ...args])])
  );

  // The helpers only call the recorded methods.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    // oxlint-disable-next-line typescript/no-unsafe-argument -- a stand-in with only the recorded methods.
    Object.assign(Object.create(null), context)
  );

  return calls;
};

describe("output", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe(getCroppedCanvas, () => {
    it("mirrors, turns and offsets the source under the crop", () => {
      const calls = recordContext();
      const source = image();
      const canvas = getCroppedCanvas(source, crop);

      expect([canvas.width, canvas.height]).toStrictEqual([100, 200]);
      expect(calls).toStrictEqual([
        ["scale", 1, 1],
        // The turned media is 600 by 1000.
        ["translate", 290, 480],
        ["rotate", Math.PI / 2],
        ["scale", -1, 1],
        ["drawImage", source, -500, -300, 1000, 600],
      ]);
    });

    it("clips a round crop and scales down to the limit", () => {
      const calls = recordContext();

      const canvas = getCroppedCanvas(image(), crop, {
        maxSize: { height: 100 },
        round: true,
      });

      expect([canvas.width, canvas.height]).toStrictEqual([50, 100]);
      expect(calls.slice(0, 4)).toStrictEqual([
        ["beginPath"],
        ["ellipse", 25, 50, 25, 50, 0, 0, Math.PI * 2],
        ["clip"],
        ["scale", 0.5, 0.5],
      ]);
    });
  });

  describe(getCroppedBlob, () => {
    it("passes the type and quality to the encoder", async () => {
      recordContext();

      const toBlob = vi
        .spyOn(HTMLCanvasElement.prototype, "toBlob")
        .mockImplementation((done) => {
          done(new Blob());
        });

      await getCroppedBlob(image(), crop, { quality: 0.5, type: "image/webp" });

      expect(toBlob).toHaveBeenCalledWith(
        expect.any(Function),
        "image/webp",
        0.5
      );
    });

    it("explains a tainted canvas", async () => {
      recordContext();
      vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(() => {
        throw new DOMException("tainted", "SecurityError");
      });

      await expect(getCroppedBlob(image(), crop)).rejects.toThrow(/CORS/u);
    });
  });
});
