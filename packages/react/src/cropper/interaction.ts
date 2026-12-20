/** Pointer, pinch, wheel and keyboard input on the viewport. */

import * as React from "react";

import type { CropperController } from "./controller";
import {
  HANDLE_POSITIONS,
  moveCrop,
  panView,
  resizeCrop,
  zoomFrameCrop,
  zoomView,
} from "./core";
import type { CropperHandlePosition, CropperPoint } from "./core";
import type { Scene } from "./scene";

/** CSS pixels an arrow key moves; a fifth of it with Shift. */
const KEY_STEP = 10;
const KEY_ZOOM = 1.1;
const WHEEL_ZOOM = 0.002;

/** Trackpad pinches arrive as `ctrl` wheel events with far smaller deltas. */
const PINCH_WHEEL_ZOOM = 0.01;
const WHEEL_IDLE = 200;

/** Elements inside the viewport that keep their own pointer. */
const INTERACTIVE =
  'a[href], button, input, select, textarea, [role="slider"], [data-cropper-ignore]';

const ARROWS = new Map<string, CropperPoint>([
  ["ArrowDown", { x: 0, y: 1 }],
  ["ArrowLeft", { x: -1, y: 0 }],
  ["ArrowRight", { x: 1, y: 0 }],
  ["ArrowUp", { x: 0, y: -1 }],
]);

type Gesture =
  | { kind: "pan" | "move"; start: Scene; origin: CropperPoint }
  | {
      kind: "resize";
      start: Scene;
      origin: CropperPoint;
      handle: CropperHandlePosition;
    }
  | {
      kind: "pinch";
      start: Scene;
      origin: CropperPoint;
      distance: number;
    };

/** Where a pointer is, measured from the viewport's centre. */
const getPoint = (
  element: Element,
  event: { clientX: number; clientY: number }
): CropperPoint => {
  const rect = element.getBoundingClientRect();

  return {
    x: event.clientX - rect.left - rect.width / 2,
    y: event.clientY - rect.top - rect.height / 2,
  };
};

const getMidpoint = (first: CropperPoint, second: CropperPoint) => ({
  x: (first.x + second.x) / 2,
  y: (first.y + second.y) / 2,
});

const getDistance = (first: CropperPoint, second: CropperPoint) =>
  Math.hypot(second.x - first.x, second.y - first.y) || 1;

const findHandle = (target: Element) =>
  HANDLE_POSITIONS.find(
    (position) => target.closest(`[data-cropper-handle="${position}"]`) !== null
  );

/** A press that is not the cropper's: another button, or a control placed inside the viewport. */
const isForeignPress = (
  event: React.PointerEvent<HTMLElement>,
  target: Element
) => {
  if (event.pointerType === "mouse" && event.button !== 0) {
    return true;
  }

  const element = event.currentTarget;

  return target !== element && element.contains(target.closest(INTERACTIVE));
};

/** A key that is not the cropper's: handled already, a chord, or typed into something inside. */
const isForeignKey = (event: React.KeyboardEvent<HTMLElement>) => {
  if (event.defaultPrevented || event.target !== event.currentTarget) {
    return true;
  }

  return event.ctrlKey || event.metaKey;
};

/** Moves the crop, or resizes a selection with Alt, by one arrow key press. */
const nudgeCrop = (
  scene: Scene,
  arrow: CropperPoint,
  event: React.KeyboardEvent,
  minSize: number
) => {
  const step = event.shiftKey ? KEY_STEP / 5 : KEY_STEP;

  const delta = {
    x: (arrow.x * step) / scene.camera.scale,
    y: (arrow.y * step) / scene.camera.scale,
  };

  const { crop } = scene.value;

  if (scene.mode === "frame") {
    // The arrows move the picture, so the crop moves the other way.
    return moveCrop(crop, { x: -delta.x, y: -delta.y }, scene.bounds);
  }

  return event.altKey
    ? resizeCrop(crop, "se", delta, scene.bounds, {
        aspectRatio: scene.aspectRatio,
        minSize,
      })
    : moveCrop(crop, delta, scene.bounds);
};

/** The zoom, turn and flip keys; false for any other key. */
const runCommand = (
  controller: CropperController,
  scene: Scene,
  event: React.KeyboardEvent
) => {
  const key = event.key.toLowerCase();
  const center = { x: 0, y: 0 };

  if (key === "+" || key === "=") {
    controller.zoomAt(scene.zoom * KEY_ZOOM, center, "keyboard", event);
  } else if (key === "-" || key === "_") {
    controller.zoomAt(scene.zoom / KEY_ZOOM, center, "keyboard", event);
  } else if (key === "r") {
    controller.rotate(event.shiftKey ? -90 : 90, "keyboard", event);
  } else if (key === "h" || key === "v") {
    controller.flip(key === "h" ? "x" : "y", "keyboard", event);
  } else {
    return false;
  }

  return true;
};

/** What one pointer landing on `target` starts. */
const startDrag = (
  scene: Scene,
  target: Element,
  origin: CropperPoint,
  readOnly: boolean
): Gesture | null => {
  if (scene.mode === "frame") {
    return readOnly ? null : { kind: "pan", start: scene, origin };
  }

  const handle = readOnly ? undefined : findHandle(target);

  if (handle !== undefined) {
    return { kind: "resize", start: scene, handle, origin };
  }

  const onBox =
    !readOnly && target.closest("[data-cropper-selection]") !== null;

  return { kind: onBox ? "move" : "pan", start: scene, origin };
};

const useCropperGestures = (controller: CropperController) => {
  const { readScene, change, changeView, commit, setInteraction } = controller;
  const { disabled, readOnly, minZoom, maxZoom } = controller.state;
  const pointers = React.useRef(new Map<number, CropperPoint>());
  const gesture = React.useRef<Gesture | null>(null);

  const limits = { maxZoom, minZoom };

  const start = (next: Gesture | null) => {
    gesture.current = next;
    setInteraction(next?.kind ?? "none");
  };

  const startPinch = () => {
    const scene = readScene();
    const [first, second] = [...pointers.current.values()];

    if (scene && first && second) {
      start({
        distance: getDistance(first, second),
        kind: "pinch",
        origin: getMidpoint(first, second),
        start: scene,
      });
    }
  };

  const movePinch = (
    active: Extract<Gesture, { kind: "pinch" }>,
    event: React.PointerEvent
  ) => {
    const [first, second] = [...pointers.current.values()];

    if (!(first && second)) {
      return;
    }

    const { start: scene, origin } = active;
    const zoom = scene.zoom * (getDistance(first, second) / active.distance);
    const middle = getMidpoint(first, second);
    const delta = { x: middle.x - origin.x, y: middle.y - origin.y };

    if (scene.mode === "selection") {
      const zoomed = zoomView(
        scene.view,
        zoom,
        origin,
        scene.viewport,
        scene.bounds,
        limits
      );

      changeView(
        panView(zoomed, delta, scene.viewport, scene.bounds, limits),
        "pinch",
        event
      );
    } else if (!readOnly) {
      const zoomed = zoomFrameCrop(
        scene.value.crop,
        zoom,
        { x: origin.x / scene.box.width, y: origin.y / scene.box.height },
        scene.bounds,
        limits
      );

      const scale = scene.box.width / zoomed.width;

      const crop = moveCrop(
        zoomed,
        { x: -delta.x / scale, y: -delta.y / scale },
        scene.bounds
      );

      change({ ...scene.value, crop }, "pinch", event);
    }
  };

  const moveDrag = (
    active: Exclude<Gesture, { kind: "pinch" }>,
    point: CropperPoint,
    event: React.PointerEvent
  ) => {
    const { start: scene, origin } = active;
    const delta = { x: point.x - origin.x, y: point.y - origin.y };
    const { scale } = scene.camera;
    const media = { x: delta.x / scale, y: delta.y / scale };

    if (active.kind === "pan" && scene.mode === "selection") {
      changeView(
        panView(scene.view, delta, scene.viewport, scene.bounds, limits),
        "pointer",
        event
      );

      return;
    }

    let { crop } = scene.value;

    if (active.kind === "resize") {
      crop = resizeCrop(crop, active.handle, media, scene.bounds, {
        aspectRatio: scene.aspectRatio,
        minSize: controller.minSize,
      });
    } else {
      // A frame pan drags the picture, so the crop moves the other way.
      const direction = active.kind === "pan" ? -1 : 1;
      crop = moveCrop(
        crop,
        { x: direction * media.x, y: direction * media.y },
        scene.bounds
      );
    }

    change({ ...scene.value, crop }, "pointer", event);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    const element = event.currentTarget;
    const { target } = event;

    const scene = disabled || pointers.current.size >= 2 ? null : readScene();

    if (
      scene === null ||
      !(target instanceof Element) ||
      isForeignPress(event, target)
    ) {
      return;
    }

    // Stops the browser dragging the picture or selecting text; focus is then ours to give.
    event.preventDefault();
    element.focus({ preventScroll: true });
    element.setPointerCapture?.(event.pointerId);

    const point = getPoint(element, event);
    pointers.current.set(event.pointerId, point);

    if (pointers.current.size === 2) {
      startPinch();
    } else {
      start(startDrag(scene, target, point, readOnly));
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (!pointers.current.has(event.pointerId)) {
      return;
    }

    const point = getPoint(event.currentTarget, event);
    pointers.current.set(event.pointerId, point);
    const active = gesture.current;

    if (active?.kind === "pinch") {
      movePinch(active, event);
    } else if (active) {
      moveDrag(active, point, event);
    }
  };

  const onPointerEnd = (event: React.PointerEvent<HTMLElement>) => {
    if (!pointers.current.delete(event.pointerId)) {
      return;
    }

    const [remaining] = [...pointers.current.values()];
    const scene = readScene();

    if (remaining && scene) {
      // One finger left after a pinch carries on panning from where it is.
      start(startDrag(scene, event.currentTarget, remaining, readOnly));
    } else {
      start(null);
      commit();
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    const scene = disabled || isForeignKey(event) ? null : readScene();

    if (scene === null) {
      return;
    }

    const arrow = ARROWS.get(event.key);

    if (arrow) {
      if (!readOnly) {
        const crop = nudgeCrop(scene, arrow, event, controller.minSize);
        change({ ...scene.value, crop }, "keyboard", event);
        controller.reveal();
      }
    } else if (event.altKey || !runCommand(controller, scene, event)) {
      return;
    }

    event.preventDefault();
  };

  return {
    onKeyDown,
    onPointerDown,
    onPointerMove,
    onBlur: commit,
    onKeyUp: commit,
    onLostPointerCapture: onPointerEnd,
    onPointerCancel: onPointerEnd,
    onPointerUp: onPointerEnd,
  };
};

/**
 * Wheel zoom. Attached by hand because React's wheel listeners are passive and could not keep the
 * page from scrolling underneath.
 */
const useCropperWheel = (
  element: HTMLElement | null,
  controller: CropperController,
  enabled: boolean
) => {
  const latest = React.useRef(controller);

  React.useInsertionEffect(() => {
    latest.current = controller;
  });

  // oxlint-disable-next-line sonarjs/no-inconsistent-returns -- an effect returns its cleanup, or nothing.
  React.useEffect(() => {
    if (element === null || !enabled) {
      return;
    }

    let idle: ReturnType<typeof setTimeout> | undefined;

    const onWheel = (event: WheelEvent) => {
      const { readScene, state, zoomAt, commit } = latest.current;
      const scene = readScene();

      if (
        scene === null ||
        state.disabled ||
        (state.readOnly && scene.mode === "frame")
      ) {
        return;
      }

      event.preventDefault();

      // Lines and pages, as Firefox and some mice report, in pixels.
      const unit = [1, 16, 400][event.deltaMode] ?? 1;
      const speed = event.ctrlKey ? PINCH_WHEEL_ZOOM : WHEEL_ZOOM;

      zoomAt(
        scene.zoom * Math.exp(-event.deltaY * unit * speed),
        getPoint(element, event),
        "wheel",
        event
      );
      clearTimeout(idle);
      idle = setTimeout(commit, WHEEL_IDLE);
    };

    // Safari would zoom the page on a pinch despite `touch-action`.
    const onGesture = (event: Event) => {
      event.preventDefault();
    };

    // oxlint-disable-next-line github/require-passive-events -- it must keep the page from scrolling.
    element.addEventListener("wheel", onWheel, { passive: false });
    element.addEventListener("gesturestart", onGesture);

    // oxlint-disable-next-line typescript/consistent-return -- the effect's cleanup.
    return () => {
      clearTimeout(idle);
      element.removeEventListener("wheel", onWheel);
      element.removeEventListener("gesturestart", onGesture);
    };
  }, [element, enabled]);
};

export { useCropperGestures, useCropperWheel };
