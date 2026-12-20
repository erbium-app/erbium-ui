import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import {
  Cropper,
  CropperFrame,
  CropperImage,
  CropperViewport,
  CropperZoom,
} from "#components/cropper";

/* jsdom has no layout: give the viewport and the image a size. */
const renderCropper = () => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(400);
  vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(
    800
  );
  vi.spyOn(HTMLImageElement.prototype, "naturalHeight", "get").mockReturnValue(
    800
  );

  const { container } = render(
    <Cropper aspectRatio={1} maxZoom={1.2}>
      <CropperViewport>
        <CropperImage src="photo.png" />
        <CropperFrame />
      </CropperViewport>
      <CropperZoom />
    </Cropper>
  );

  for (const image of container.querySelectorAll("img")) {
    fireEvent.load(image);
  }
};

describe(CropperZoom, () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("zooms with its buttons and disables them at the limits", () => {
    renderCropper();
    const zoomIn = screen.getByRole("button", { name: "Zoom in" });
    const zoomOut = screen.getByRole("button", { name: "Zoom out" });

    expect(zoomOut.getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(zoomIn);

    expect(zoomIn.getAttribute("aria-disabled")).toBe("true");
    expect(zoomOut.getAttribute("aria-disabled")).not.toBe("true");

    fireEvent.click(zoomOut);

    expect(zoomOut.getAttribute("aria-disabled")).toBe("true");
  });
});
