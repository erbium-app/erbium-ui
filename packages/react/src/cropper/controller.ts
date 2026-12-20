/** The root's state, the changes that can be made to it, and the context the parts read. */

import * as React from "react";

import { createChangeDetails } from "#internal/change-details";
import type { ChangeDetails } from "#internal/change-details";
import { missingContext } from "#internal/dom";
import { useControlledState } from "#internal/use-controlled-state";
import { useStableCallback } from "#internal/use-stable-callback";

import {
  flipValue,
  revealRect,
  rotateValue,
  zoomFrameCrop,
  zoomView,
} from "./core";
import type {
  CropperCrop,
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
  /** `value` flattened for `getCroppedBlob`. */
  crop: CropperCrop | null;
  /** How tight a frame crop is, or how far a selection workspace is magnified. */
  zoom: number;
  mode: CropperMode;
  mediaSize: CropperSize | null;
  /** The crop's size on screen, in CSS pixels. */
  boxSize: CropperSize | null;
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

const useCropperController = (options: CropperOptions) => {
  const { disabled, readOnly, minZoom, maxZoom } = options;

  const [value, setValue] = useControlledState<CropperValue | null>(
    options.value,
    options.defaultValue ?? null
  );

  const [view, setView] = React.useState<CropperView | null>(null);
  const [mediaSize, setMediaSize] = React.useState<CropperSize | null>(null);
  const [viewport, setViewport] = React.useState<CropperSize | null>(null);

  const [interaction, setInteraction] =
    React.useState<CropperInteraction>("none");

  const [announcement, setAnnouncement] = React.useState("");
  const [selections, registerSelection] = usePartCount();
  const [descriptions, registerDescription] = usePartCount();
  const mode: CropperMode = selections > 0 ? "selection" : "frame";

  const inputs: SceneInputs = {
    aspectRatio: options.aspectRatio,
    media: mediaSize,
    minSize: options.minSize,
    maxZoom,
    minZoom,
    mode,
    value,
    view,
    viewport,
  };

  const scene = getScene(inputs);

  // Events can arrive faster than renders, so changes are also written here as they are accepted.
  const inputsRef = React.useRef(inputs);
  React.useInsertionEffect(() => {
    inputsRef.current = inputs;
  });

  const pendingRef = React.useRef<Pending | null>(null);
  const sourceRef = React.useRef<CropperSource | null>(null);
  const sourceKeyRef = React.useRef<string | null>(null);

  const readScene = useStableCallback(() => getScene(inputsRef.current));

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

      inputsRef.current = { ...inputsRef.current, value: next };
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
      inputsRef.current = { ...inputsRef.current, view: next };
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

  /** Zooms whichever the mode zooms, around a point measured from the viewport's centre. */
  const zoomAt = useStableCallback(
    (
      zoom: number,
      anchor: CropperPoint,
      reason: CropperChangeReason,
      event?: Pending["event"]
    ) => {
      const current = readScene();

      if (disabled || current === null) {
        return;
      }

      const limits = { maxZoom, minZoom };

      if (current.mode === "selection") {
        changeView(
          zoomView(
            current.view,
            zoom,
            anchor,
            current.viewport,
            current.bounds,
            limits
          ),
          reason,
          event
        );
      } else if (!readOnly) {
        const crop = zoomFrameCrop(
          current.value.crop,
          zoom,
          {
            x: anchor.x / current.box.width,
            y: anchor.y / current.box.height,
          },
          current.bounds,
          limits
        );

        change({ ...current.value, crop }, reason, event);
      }
    }
  );

  /** Keeps a crop moved by keyboard in sight in a zoomed workspace. */
  const reveal = useStableCallback(() => {
    const current = readScene();

    if (current?.mode === "selection") {
      const next = revealRect(
        current.view,
        current.value.crop,
        current.viewport,
        current.bounds,
        { maxZoom, minZoom }
      );

      inputsRef.current = { ...inputsRef.current, view: next };
      setView(next);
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
    boxSize:
      scene === null
        ? null
        : { height: scene.box.height, width: scene.box.width },
    crop:
      scene === null
        ? null
        : {
            ...scene.value.crop,
            flipX: scene.value.flipX,
            flipY: scene.value.flipY,
            rotation: scene.value.rotation,
          },
    ready: scene !== null,
    value: scene?.value ?? null,
    zoom: scene?.zoom ?? Math.max(1, minZoom),
    disabled,
    interaction,
    maxZoom,
    mediaSize,
    minZoom,
    mode,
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
        ...inputsRef.current,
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
        const settled = getScene({ ...inputsRef.current, value: next });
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
    minSize: options.minSize,
    setViewport: resize,
    actions,
    announcement,
    change,
    changeView,
    commit,
    descriptions,
    flip,
    readScene,
    registerDescription,
    registerSelection,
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
