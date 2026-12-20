/** The root's state, the changes that can be made to it, and the context the parts read. */

import * as React from "react";

import { createChangeDetails } from "#internal/change-details";
import type { ChangeDetails } from "#internal/change-details";
import { missingContext } from "#internal/dom";
import { useControlledState } from "#internal/use-controlled-state";
import { useStableCallback } from "#internal/use-stable-callback";

import type { CropperBehavior, CropperLimits, CropperPatch } from "./behavior";
import { flipValue, rotateValue } from "./core";
import type {
  CropperMode,
  CropperPoint,
  CropperSize,
  CropperValue,
  CropperView,
} from "./core";
import { getCroppedBlob, getCroppedCanvas } from "./output";
import type { CropperOutputOptions, CropperSource } from "./output";
import { getScene } from "./scene";
import type { Scene, SceneInputs } from "./scene";

type CropperChangeReason =
  | "pointer"
  | "pinch"
  | "wheel"
  | "keyboard"
  | "action";

type CropperChangeDetails = ChangeDetails<CropperChangeReason>;

type CropperInteraction = "none" | "pan" | "pinch" | "move" | "resize";

interface CropperAnnouncement {
  value: CropperValue;
  zoom: number;
  reason: CropperChangeReason;
}

interface CropperState {
  /** `null` until the media and the viewport have been measured. */
  value: CropperValue | null;
  /** How tight a frame crop is, or how far a selection workspace is magnified. */
  zoom: number;
  mode: CropperMode;
  interaction: CropperInteraction;
  /** The media is loaded and measured, so there is a crop. */
  ready: boolean;
  disabled: boolean;
  readOnly: boolean;
  aspectRatio: number | undefined;
  minZoom: number;
  maxZoom: number;
}

interface CropperActions {
  /** Sets the crop and orientation, brought inside the media and the limits. */
  setValue: (value: CropperValue) => void;
  /**
   * Zooms around `anchor`, in CSS pixels from the viewport's top-left; its centre by default. A
   * slider passes `commit: false` while it is dragged, and leaves it out on release.
   */
  setZoom: (
    zoom: number,
    options?: { anchor?: CropperPoint; commit?: boolean }
  ) => void;
  /** Turns a quarter turn, clockwise by default. */
  rotate: (delta?: 90 | -90) => void;
  /** Mirrors as seen: `"x"` swaps left and right. */
  flip: (axis: "x" | "y") => void;
  /** Back to `defaultValue`, or to the crop shown at first. */
  reset: () => void;
  /** Draws the current crop of the media. */
  getCanvas: (options?: CropperOutputOptions) => HTMLCanvasElement;
  /** `getCanvas` as a file. */
  getBlob: (options?: CropperOutputOptions) => Promise<Blob>;
}

interface CropperApi {
  state: CropperState;
  actions: CropperActions;
}

interface CropperOptions {
  behavior: CropperBehavior;
  value: CropperValue | null | undefined;
  defaultValue: CropperValue | null | undefined;
  onValueChange:
    | ((value: CropperValue, details: CropperChangeDetails) => void)
    | undefined;
  onValueCommitted:
    | ((value: CropperValue, details: CropperChangeDetails) => void)
    | undefined;
  getAnnouncement: ((details: CropperAnnouncement) => string) | undefined;
  aspectRatio: number | undefined;
  minSize: number;
  minZoom: number;
  maxZoom: number;
  disabled: boolean;
  readOnly: boolean;
}

interface Pending {
  reason: CropperChangeReason;
  event: Event | { nativeEvent: Event } | undefined;
  /** The value changed, so the commit reports it; a workspace zoom only announces. */
  changed: boolean;
}

const getDefaultAnnouncement = ({ value, zoom }: CropperAnnouncement) => {
  const parts = [
    `Zoom ${Number(zoom.toFixed(1))} times.`,
    `Crop ${Math.round(value.crop.width)} by ${Math.round(value.crop.height)} pixels.`,
  ];

  if (value.rotation !== 0) {
    parts.push(`Rotated ${value.rotation} degrees.`);
  }

  if (value.flipX || value.flipY) {
    parts.push("Flipped.");
  }

  return parts.join(" ");
};

const listValue = ({ crop, rotation, flipX, flipY }: CropperValue) => [
  crop.x,
  crop.y,
  crop.width,
  crop.height,
  rotation,
  flipX,
  flipY,
];

const sameValue = (a: CropperValue, b: CropperValue) => {
  const other = listValue(b);

  const own = listValue(a);

  return (
    own.length === other.length &&
    own.every((part, index) => part === other[index])
  );
};

/** A count of mounted parts, for behaviour that follows from what was rendered. */
const usePartCount = () => {
  const [count, setCount] = React.useState(0);

  const register = React.useCallback(() => {
    setCount((current) => current + 1);

    return () => {
      setCount((current) => current - 1);
    };
  }, []);

  return [count, register] as const;
};

/** State that can also be read between renders: events arrive faster than React re-renders. */
const useLiveState = <T>(state: T, setState: (next: T) => void) => {
  const ref = React.useRef(state);
  React.useInsertionEffect(() => {
    ref.current = state;
  });

  const read = useStableCallback(() => ref.current);

  const write = useStableCallback((next: T) => {
    ref.current = next;
    setState(next);
  });

  return [read, write] as const;
};

const useCropperController = (options: CropperOptions) => {
  const { behavior, disabled, readOnly, minZoom, maxZoom, minSize } = options;

  const [value, setValueState] = useControlledState<CropperValue | null>(
    options.value,
    options.defaultValue ?? null
  );

  const [heldView, setHeldView] = React.useState<CropperView | null>(null);
  const view = heldView;
  const [mediaSize, setMediaSize] = React.useState<CropperSize | null>(null);
  const [viewport, setViewport] = React.useState<CropperSize | null>(null);

  const [interaction, setInteraction] =
    React.useState<CropperInteraction>("none");

  const [announcement, setAnnouncement] = React.useState("");
  const [descriptions, registerDescription] = usePartCount();
  const limits: CropperLimits = { maxZoom, minSize, minZoom };

  const inputs: SceneInputs = {
    aspectRatio: options.aspectRatio,
    media: mediaSize,
    behavior,
    limits,
    value,
    view,
    viewport,
  };

  const scene = getScene(inputs);

  // What events build on: the last render's inputs, with the value and view as last written.
  const inputsRef = React.useRef(inputs);
  React.useInsertionEffect(() => {
    inputsRef.current = inputs;
  });
  const [readValue, setValue] = useLiveState(value, setValueState);
  const [readView, setView] = useLiveState(view, setHeldView);

  const pendingRef = React.useRef<Pending | null>(null);
  const sourceRef = React.useRef<CropperSource | null>(null);
  const sourceKeyRef = React.useRef<string | null>(null);

  const readInputs = (): SceneInputs => ({
    ...inputsRef.current,
    value: readValue(),
    view: readView(),
  });

  const readScene = useStableCallback(() => getScene(readInputs()));

  /** Reports a new value; false when a callback cancelled it. */
  const change = useStableCallback(
    (
      next: CropperValue,
      reason: CropperChangeReason,
      event?: Pending["event"]
    ) => {
      const current = readScene();

      if (current === null || sameValue(current.value, next)) {
        return false;
      }

      const details = createChangeDetails(reason, event);
      options.onValueChange?.(next, details);

      if (details.isCanceled) {
        return false;
      }

      pendingRef.current = { changed: true, event, reason };
      setValue(next);

      return true;
    }
  );

  const changeView = useStableCallback(
    (
      next: CropperView | null,
      reason: CropperChangeReason,
      event?: Pending["event"]
    ) => {
      pendingRef.current = {
        changed: pendingRef.current?.changed ?? false,
        event,
        reason,
      };
      setView(next);
    }
  );

  /** Ends a change: tells the consumer and screen readers where things came to rest. */
  const commit = useStableCallback(() => {
    const pending = pendingRef.current;
    const current = readScene();

    if (pending === null || current === null) {
      return;
    }

    pendingRef.current = null;

    if (pending.changed) {
      options.onValueCommitted?.(
        current.value,
        createChangeDetails(pending.reason, pending.event)
      );
    }

    setAnnouncement(
      (options.getAnnouncement ?? getDefaultAnnouncement)({
        reason: pending.reason,
        value: current.value,
        zoom: current.zoom,
      })
    );
  });

  /** Makes the change input asked for, unless the cropper does not allow it. */
  const apply = useStableCallback(
    (
      patch: CropperPatch,
      reason: CropperChangeReason,
      event?: Pending["event"]
    ) => {
      const current = readScene();

      if (disabled || current === null) {
        return;
      }

      if (patch.view !== undefined) {
        changeView(patch.view, reason, event);
      } else if (!readOnly) {
        change({ ...current.value, crop: patch.crop }, reason, event);
      }
    }
  );

  /** Zooms around a point measured from the viewport's centre. */
  const zoomAt = useStableCallback(
    (
      zoom: number,
      anchor: CropperPoint,
      reason: CropperChangeReason,
      event?: Pending["event"]
    ) => {
      const current = readScene();

      if (current !== null) {
        apply(behavior.zoom(current, zoom, anchor, limits), reason, event);
      }
    }
  );

  /** Keeps a crop moved by keyboard in sight in a zoomed workspace. */
  const reveal = useStableCallback(() => {
    const current = readScene();

    if (current !== null) {
      setView(behavior.reveal(current, limits));
    }
  });

  /** An orientation change, which also refits the workspace. */
  const orient = useStableCallback(
    (
      turn: (scene: Scene) => CropperValue,
      reason: CropperChangeReason,
      event?: Pending["event"]
    ) => {
      const current = readScene();

      if (disabled || readOnly || current === null) {
        return;
      }

      if (change(turn(current), reason, event)) {
        changeView(null, reason, event);
      }
    }
  );

  const rotate = useStableCallback(
    (
      delta: 90 | -90,
      reason: CropperChangeReason,
      event?: Pending["event"]
    ) => {
      orient(
        (current) =>
          rotateValue(current.value, delta, current.media, {
            lockAspect: current.aspectRatio !== undefined,
          }),
        reason,
        event
      );
    }
  );

  const flip = useStableCallback(
    (
      axis: "x" | "y",
      reason: CropperChangeReason,
      event?: Pending["event"]
    ) => {
      orient(
        (current) => flipValue(current.value, axis, current.media),
        reason,
        event
      );
    }
  );

  const getSource = () => {
    const current = readScene();

    if (sourceRef.current === null || current === null) {
      throw new Error(
        "Cropper: there is no crop to draw until the media has loaded. Check `state.ready`."
      );
    }

    return {
      crop: {
        ...current.value.crop,
        flipX: current.value.flipX,
        flipY: current.value.flipY,
        rotation: current.value.rotation,
      },
      source: sourceRef.current,
    };
  };

  const getCanvas = useStableCallback((output?: CropperOutputOptions) => {
    const { source, crop } = getSource();

    return getCroppedCanvas(source, crop, output);
  });

  const getBlob = useStableCallback(async (output?: CropperOutputOptions) => {
    const { source, crop } = getSource();

    return await getCroppedBlob(source, crop, output);
  });

  const setMedia = useStableCallback(
    (
      source: CropperSource | null,
      size: CropperSize | null,
      key: string | null
    ) => {
      sourceRef.current = source;

      if (size === null) {
        setMediaSize(null);

        return;
      }

      // Another picture: a crop chosen on the last one means nothing on it.
      if (sourceKeyRef.current !== null && sourceKeyRef.current !== key) {
        setValue(null);
        setView(null);
      }

      sourceKeyRef.current = key;
      setMediaSize((current) =>
        current?.width === size.width && current.height === size.height
          ? current
          : size
      );
    }
  );

  const resize = React.useCallback((next: CropperSize | null) => {
    setViewport((current) =>
      current?.width === next?.width && current?.height === next?.height
        ? current
        : next
    );
  }, []);

  const state: CropperState = {
    aspectRatio: options.aspectRatio,
    mode: behavior.mode,
    ready: scene !== null,
    value: scene?.value ?? null,
    zoom: scene?.zoom ?? Math.max(1, minZoom),
    disabled,
    interaction,
    maxZoom,
    minZoom,
    readOnly,
  };

  const actions: CropperActions = {
    getBlob,
    getCanvas,
    flip: (axis) => {
      flip(axis, "action");
      commit();
    },
    reset: () => {
      const current = readScene();

      if (disabled || readOnly || current === null) {
        return;
      }

      const initial = getScene({
        ...readInputs(),
        value: options.defaultValue ?? null,
        view: null,
      });

      if (initial !== null) {
        change(initial.value, "action");
      }

      // Stored as unchosen again, so the default keeps following the viewport's shape.
      if ((options.defaultValue ?? null) === null) {
        setValue(null);
      }

      changeView(null, "action");
      commit();
    },
    rotate: (delta = 90) => {
      rotate(delta, "action");
      commit();
    },
    setValue: (next) => {
      if (!(disabled || readOnly)) {
        const settled = getScene({ ...readInputs(), value: next });
        change(settled?.value ?? next, "action");
        commit();
      }
    },
    setZoom: (zoom, { anchor, commit: ends = true } = {}) => {
      const current = readScene();

      if (current === null) {
        return;
      }

      const offset =
        anchor === undefined
          ? { x: 0, y: 0 }
          : {
              x: anchor.x - current.viewport.width / 2,
              y: anchor.y - current.viewport.height / 2,
            };

      zoomAt(zoom, offset, "action");

      if (ends) {
        commit();
      }
    },
  };

  return {
    setViewport: resize,
    actions,
    announcement,
    apply,
    behavior,
    commit,
    descriptions,
    flip,
    limits,
    readScene,
    registerDescription,
    reveal,
    rotate,
    scene,
    setInteraction,
    setMedia,
    state,
    zoomAt,
  };
};

type CropperController = ReturnType<typeof useCropperController> & {
  descriptionId: string;
};

const CropperContext = React.createContext<CropperController | null>(null);

const useCropperContext = (part: string): CropperController =>
  React.use(CropperContext) ?? missingContext(part, "<Cropper.Root>");

/** The surrounding cropper's state, and the actions its controls are built from. */
const useCropper = (): CropperApi => {
  const { state, actions } = useCropperContext("useCropper");

  return { actions, state };
};

export { CropperContext, useCropper, useCropperContext, useCropperController };

export type {
  CropperActions,
  CropperAnnouncement,
  CropperApi,
  CropperChangeDetails,
  CropperChangeReason,
  CropperController,
  CropperInteraction,
  CropperOptions,
  CropperState,
};
