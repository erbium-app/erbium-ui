import { act, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { Cropper, SelectionCropper, useCropper } from "./client";
import type { CropperApi } from "./controller";
import type { CropperValue } from "./core";
import type { SelectionCropperRootProps } from "./parts";

/* jsdom has no layout: give the viewport a 500 by 300 box at the page's corner. */
const SIZE = { height: 300, width: 500 };

const api = React.createRef<CropperApi>();

const Probe = () => {
  const cropper = useCropper();
  React.useLayoutEffect(() => {
    api.current = cropper;
  });

  return null;
};

/** An element the rendered cropper is known to hold. */
const find = (container: Element, selector: string) => {
  const element = container.querySelector(selector);

  if (element === null) {
    throw new Error(`Nothing matches ${selector}.`);
  }

  return element;
};

const setup = (
  props: SelectionCropperRootProps = {},
  overlay: React.ReactNode = <Cropper.Frame />,
  Root: React.FC<SelectionCropperRootProps> = Cropper.Root,
  square = true
) => {
  const view = render(
    <Root {...(square && { aspectRatio: 1 })} {...props}>
      <Cropper.Viewport>
        <Cropper.Image src="photo.png" />
        {overlay}
      </Cropper.Viewport>
      <Cropper.Rotate />
      <Probe />
    </Root>
  );

  fireEvent.load(find(view.container, "img"));

  return { ...view, viewport: screen.getByRole("application") };
};

const crop = () => api.current?.state.value?.crop;

/** A pointer event at a viewport position, measured from its top-left. */
const pointer = (
  type: "pointerDown" | "pointerMove" | "pointerUp",
  target: Element,
  x: number,
  y: number,
  pointerId = 1
) => {
  const at = { clientX: x, clientY: y };

  fireEvent[type](target, {
    ...at,
    button: 0,
    pointerId,
    pointerType: "touch",
  });
};

const drag = (target: Element, dx: number, dy: number) => {
  pointer("pointerDown", target, 250, 150);
  pointer("pointerMove", target, 250 + dx, 150 + dy);
  pointer("pointerUp", target, 250 + dx, 150 + dy);
};

const select = (props: SelectionCropperRootProps = {}) => {
  const view = setup(
    props,
    <SelectionCropper.Selection />,
    SelectionCropper.Root,
    false
  );

  return {
    ...view,
    box: find(view.container, "[data-cropper-selection]"),
    handle: (position: string) =>
      find(view.container, `[data-position="${position}"]`),
  };
};

describe("cropper", () => {
  beforeEach(() => {
    // jsdom refuses to capture a pointer that only a test invented.
    if ("setPointerCapture" in Element.prototype) {
      vi.spyOn(Element.prototype, "setPointerCapture").mockReturnValue();
    }

    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
      SIZE.width
    );
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(
      SIZE.height
    );
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect(SIZE)
    );
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(
      1000
    );
    vi.spyOn(
      HTMLImageElement.prototype,
      "naturalHeight",
      "get"
    ).mockReturnValue(600);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe("frame", () => {
    it("starts with the largest crop once the image has loaded", () => {
      setup();

      expect(api.current?.state).toMatchObject({
        mode: "frame",
        ready: true,
        value: { crop: { height: 600, width: 600, x: 200, y: 0 } },
        zoom: 1,
      });
    });

    it("drags the picture and commits once", () => {
      const onValueCommitted = vi.fn<(value: CropperValue) => void>();
      const { viewport } = setup({ onValueCommitted });

      drag(viewport, 50, 0);

      // The frame shows 600 media pixels in 300, so the crop moves 100 the other way.
      expect(crop()?.x).toBe(100);
      expect(onValueCommitted).toHaveBeenCalledOnce();
    });

    it("keeps its state when a change is cancelled", () => {
      const { viewport } = setup({
        onValueChange: (_value, details) => {
          details.cancel();
        },
      });

      drag(viewport, 50, 0);

      expect(crop()?.x).toBe(200);
    });

    it("does not change a controlled value by itself", () => {
      const controlled: CropperValue = {
        crop: { height: 300, width: 300, x: 0, y: 0 },
        flipX: false,
        flipY: false,
        rotation: 0,
      };

      const onValueChange = vi.fn<(value: CropperValue) => void>();
      const { viewport } = setup({ onValueChange, value: controlled });

      drag(viewport, -10, 0);

      expect(onValueChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ rotation: 0 }),
        expect.objectContaining({ reason: "pointer" })
      );
      expect(crop()).toStrictEqual(controlled.crop);
    });

    it("zooms and pans with two pointers", () => {
      const { viewport } = setup();

      pointer("pointerDown", viewport, 200, 150, 1);
      pointer("pointerDown", viewport, 300, 150, 2);
      pointer("pointerMove", viewport, 150, 150, 1);
      pointer("pointerMove", viewport, 350, 150, 2);

      expect(api.current?.state).toMatchObject({
        interaction: "pinch",
        zoom: 2,
      });
      expect(crop()?.width).toBe(300);
    });

    it("zooms with the wheel and commits when it rests", () => {
      vi.useFakeTimers();
      const onValueCommitted = vi.fn<(value: CropperValue) => void>();
      const { viewport } = setup({ onValueCommitted });

      let allowed = true;
      act(() => {
        allowed = fireEvent.wheel(viewport, {
          clientX: 250,
          clientY: 150,
          deltaY: -100,
        });
      });

      expect(allowed).toBeFalsy();
      expect(api.current?.state.zoom).toBeCloseTo(Math.exp(0.2));
      expect(onValueCommitted).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(200);
      });

      expect(onValueCommitted).toHaveBeenCalledOnce();
    });

    it("answers the keyboard", () => {
      const { viewport, container } = setup();

      fireEvent.keyDown(viewport, { key: "ArrowRight" });
      fireEvent.keyDown(viewport, { key: "+" });
      fireEvent.keyDown(viewport, { key: "r" });
      fireEvent.keyUp(viewport, { key: "r" });

      expect(api.current?.state.value?.rotation).toBe(90);
      expect(api.current?.state.zoom).toBeCloseTo(1.1);
      expect(container.querySelector("output")?.textContent).toMatch(
        /Zoom 1.1 times\. Crop 545 by 545 pixels\. Rotated 90 degrees\./u
      );
    });

    it("drives the actions and the ready-made buttons", () => {
      const { container } = setup();

      fireEvent.click(screen.getByRole("button", { name: "Rotate clockwise" }));
      act(() => api.current?.actions.setZoom(2));
      act(() => api.current?.actions.flip("x"));

      expect(api.current?.state).toMatchObject({
        value: { flipX: true, rotation: 270 },
        zoom: 2,
      });
      expect(find(container, "[role=group]").outerHTML).toContain(
        'data-rotation="270"'
      );

      act(() => api.current?.actions.reset());

      expect(api.current?.state).toMatchObject({
        value: { flipX: false, rotation: 0 },
        zoom: 1,
      });
    });

    it("ignores input when read only or disabled", () => {
      for (const props of [{ readOnly: true }, { disabled: true }]) {
        const { viewport, unmount } = setup(props);

        drag(viewport, 50, 0);
        fireEvent.keyDown(viewport, { key: "r" });
        act(() => api.current?.actions.rotate());

        expect(api.current?.state.value).toMatchObject({
          crop: { x: 200 },
          rotation: 0,
        });

        unmount();
      }
    });
  });

  describe("selection", () => {
    it("starts as a selection with eight handles", () => {
      const { container } = select();

      expect(api.current?.state.mode).toBe("selection");
      expect(container.querySelectorAll("[data-position]")).toHaveLength(8);
      expect(crop()).toStrictEqual({ height: 480, width: 800, x: 100, y: 60 });
    });

    it("moves the box, resizes by a handle and leaves the crop on a workspace pan", () => {
      const { viewport, box, handle } = select();

      // The media fits at half size, so screen distances double.
      drag(box, 10, 5);

      expect(crop()).toMatchObject({ x: 120, y: 70 });

      drag(handle("se"), -50, -20);

      expect(crop()).toMatchObject({ height: 440, width: 700, x: 120, y: 70 });

      drag(viewport, 50, 50);

      expect(crop()).toMatchObject({ height: 440, width: 700, x: 120, y: 70 });
    });

    it("zooms the workspace, not the crop", () => {
      select();

      act(() => api.current?.actions.setZoom(2));

      expect(api.current?.state.zoom).toBe(2);
      expect(crop()?.width).toBe(800);
    });

    it("resizes with Alt and the arrows", () => {
      const { viewport } = select();

      fireEvent.keyDown(viewport, { altKey: true, key: "ArrowLeft" });

      expect(crop()).toMatchObject({ height: 480, width: 780, x: 100 });
    });
  });

  describe("parts", () => {
    it("describes the viewport, and takes other instructions", () => {
      const { viewport } = setup(
        {},
        <Cropper.Description>Place your face.</Cropper.Description>
      );

      const id = viewport.getAttribute("aria-describedby") ?? "";

      expect(document.querySelectorAll(`[id="${id}"]`)).toHaveLength(1);
      expect(document.querySelector(`#${id}`)?.textContent).toBe(
        "Place your face."
      );
    });

    it("keeps the overlay of each kind of crop under its own root", () => {
      vi.spyOn(console, "error").mockImplementation(() => {
        // React logs the error it rethrows.
      });

      expect(() =>
        render(
          <Cropper.Root>
            <SelectionCropper.Selection />
          </Cropper.Root>
        )
      ).toThrow(
        "SelectionCropper.Selection must be placed within <SelectionCropper.Root>."
      );
      expect(() =>
        render(
          <SelectionCropper.Root>
            <Cropper.Frame />
          </SelectionCropper.Root>
        )
      ).toThrow("Cropper.Frame must be placed within <Cropper.Root>.");
    });

    it("throws outside its root", () => {
      vi.spyOn(console, "error").mockImplementation(() => {
        // React logs the error it rethrows.
      });

      expect(() => render(<Cropper.Frame />)).toThrow(
        "Cropper.Frame must be placed within <Cropper.Root>."
      );
    });
  });
});
