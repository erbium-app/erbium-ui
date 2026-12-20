/** Pointer, pinch, wheel and keyboard input on the viewport. */

import * as React from "react";

import type { CropperDrag } from "./behavior";
import type { CropperController } from "./controller";
import type { CropperPoint } from "./core";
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
  | (CropperDrag & { origin: CropperPoint })
  | { kind: "pinch"; start: Scene; origin: CropperPoint; distance: number };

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

const useCropperGestures = (controller: CropperController) => {
  const { behavior, limits, readScene, apply, commit, setInteraction } =
    controller;

  const { disabled, readOnly } = controller.state;
  const pointers = React.useRef(new Map<number, CropperPoint>());
  const gesture = React.useRef<Gesture | null>(null);

  const start = (next: Gesture | null) => {
    gesture.current = next;
    setInteraction(next?.kind ?? "none");
  };

  const startDrag = (scene: Scene, target: Element, origin: CropperPoint) => {
    const drag = behavior.startDrag(scene, target, { limits, readOnly });
    start(drag && { ...drag, origin });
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

    const middle = getMidpoint(first, second);

    const pinch = {
      delta: {
        x: middle.x - active.origin.x,
        y: middle.y - active.origin.y,
      },
      origin: active.origin,
      zoom: active.start.zoom * (getDistance(first, second) / active.distance),
    };

    apply(behavior.pinch(active.start, pinch, limits), "pinch", event);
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
      startDrag(scene, target, point);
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
      const { x, y } = active.origin;
      apply(active.move({ x: point.x - x, y: point.y - y }), "pointer", event);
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
      startDrag(scene, event.currentTarget, remaining);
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
        const step =
          (event.shiftKey ? KEY_STEP / 5 : KEY_STEP) / scene.camera.scale;

        const delta = { x: arrow.x * step, y: arrow.y * step };
        const crop = behavior.nudge(scene, delta, event.altKey, limits);
        apply({ crop }, "keyboard", event);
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
      const { behavior, readScene, state, zoomAt, commit } = latest.current;
      const scene = readScene();

      if (
        scene === null ||
        state.disabled ||
        (state.readOnly && !behavior.zoomsReadOnly)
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
