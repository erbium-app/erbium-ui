import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { dataFlag, visuallyHidden } from "#internal/dom";
import { resolveStateProp } from "#internal/resolve";
import type { StateProp } from "#internal/resolve";

import {
  CropperContext,
  useCropperContext,
  useCropperController,
} from "./controller";
import type {
  CropperController,
  CropperInteraction,
  CropperOptions,
  CropperState,
} from "./controller";
import { DEFAULT_MIN_SIZE, HANDLE_POSITIONS } from "./core";
import type {
  CropperHandlePosition,
  CropperMode,
  CropperRotation,
  CropperSize,
} from "./core";
import { useCropperGestures, useCropperWheel } from "./interaction";

interface CropperPartState extends Record<string, unknown> {
  mode: CropperMode;
  interaction: CropperInteraction;
  /** A pointer is down and doing something. */
  dragging: boolean;
  pinching: boolean;
  ready: boolean;
  disabled: boolean;
  readOnly: boolean;
}

interface CropperRootState extends CropperPartState {
  rotation: CropperRotation;
  flipX: boolean;
  flipY: boolean;
}

/** `useRender`'s props, with `className` and `style` also accepting a function of state. */
type PartProps<Tag extends React.ElementType, State> = Omit<
  useRender.ComponentProps<Tag, State>,
  "className" | "style"
> & {
  className?: StateProp<string | undefined, State>;
  style?: StateProp<React.CSSProperties | undefined, State>;
};

const getPartState = ({
  state,
}: {
  state: CropperState;
}): CropperPartState => ({
  disabled: state.disabled,
  dragging: state.interaction !== "none",
  interaction: state.interaction,
  mode: state.mode,
  pinching: state.interaction === "pinch",
  readOnly: state.readOnly,
  ready: state.ready,
});

/** These are written as props, so they keep their hyphens: `data-flip-x`, not `data-flipx`. */
const spelledOut = {
  flipX: () => null,
  flipY: () => null,
  rotation: () => null,
};

/** Base UI's prop types do not admit data-* keys in object literals. */
const dataAttributes = (attributes: Record<string, string | undefined>) =>
  attributes;

const resolveLook = <State,>(
  className: StateProp<string | undefined, State> | undefined,
  style: StateProp<React.CSSProperties | undefined, State> | undefined,
  state: State
) => ({
  className: resolveStateProp(className, state),
  style: resolveStateProp(style, state),
});

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

/** Two CSS lengths added up, as a number. */
const sumLengths = (first: string, second: string) =>
  // oxlint-disable-next-line unicorn/prefer-number-coercion -- computed lengths carry `px`.
  (Number.parseFloat(first) || 0) + (Number.parseFloat(second) || 0);

// Root

interface CropperRootProps
  extends
    Omit<PartProps<"div", CropperRootState>, "defaultValue">,
    Partial<CropperOptions> {}

/**
 * Holds the crop and renders the group around the viewport and any controls. Render
 * `Cropper.Frame` inside for a fixed window with the media moving under it, or
 * `Cropper.Selection` for a box that is moved and resized.
 */
const CropperRoot = ({
  value,
  defaultValue,
  onValueChange,
  onValueCommitted,
  getAnnouncement,
  aspectRatio,
  minSize = DEFAULT_MIN_SIZE,
  minZoom = 1,
  maxZoom = 4,
  disabled = false,
  readOnly = false,
  children,
  className,
  style,
  render,
  ref,
  ...props
}: CropperRootProps) => {
  const controller = useCropperController({
    aspectRatio,
    defaultValue,
    disabled,
    getAnnouncement,
    maxZoom,
    minSize,
    minZoom,
    onValueChange,
    onValueCommitted,
    readOnly,
    value,
  });

  const descriptionId = React.useId();
  const { scene } = controller;

  const state: CropperRootState = {
    ...getPartState(controller),
    flipX: scene?.value.flipX ?? false,
    flipY: scene?.value.flipY ?? false,
    rotation: scene?.value.rotation ?? 0,
  };

  const variables: React.CSSProperties & Record<`--cropper-${string}`, string> =
    scene === null
      ? {}
      : {
          "--cropper-box-height": `${scene.box.height}px`,
          "--cropper-box-width": `${scene.box.width}px`,
          "--cropper-crop-height": percent(
            scene.value.crop.height,
            scene.bounds.height
          ),
          "--cropper-crop-width": percent(
            scene.value.crop.width,
            scene.bounds.width
          ),
          "--cropper-crop-x": percent(scene.value.crop.x, scene.bounds.width),
          "--cropper-crop-y": percent(scene.value.crop.y, scene.bounds.height),
          "--cropper-rotation": `${scene.value.rotation}deg`,
          "--cropper-zoom": String(scene.zoom),
        };

  const look = resolveLook(className, style, state);

  const element = useRender({
    ref,
    render,
    state,
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        children: (
          <>
            {children}
            {/* oxlint-disable-next-line shadcn/no-inline-styles -- the headless package ships no stylesheet. */}
            <output aria-live="polite" style={visuallyHidden}>
              {controller.announcement}
            </output>
          </>
        ),
        role: "group",
        style: variables,
        ...dataAttributes({
          "data-flip-x": dataFlag(state.flipX),
          "data-flip-y": dataFlag(state.flipY),
          "data-rotation": String(state.rotation),
        }),
      },
      { ...props, ...look }
    ),
    stateAttributesMapping: spelledOut,
  });

  return (
    <CropperContext value={{ ...controller, descriptionId }}>
      {element}
    </CropperContext>
  );
};

// Viewport

type CropperViewportState = CropperPartState;

interface CropperViewportProps extends PartProps<"div", CropperViewportState> {
  /** Zooms with the mouse wheel and trackpad. Off, the wheel scrolls the page. @default true */
  wheelZoom?: boolean;
}

/** The size inside the padding, which is how the consumer insets the frame or the workspace. */
const measure = (element: HTMLElement): CropperSize | null => {
  const style = getComputedStyle(element);

  const width =
    element.clientWidth - sumLengths(style.paddingLeft, style.paddingRight);

  const height =
    element.clientHeight - sumLengths(style.paddingTop, style.paddingBottom);

  return width > 0 && height > 0 ? { height, width } : null;
};

const INSTRUCTIONS: Record<CropperMode, string> = {
  frame:
    "Use the arrow keys to move the image, plus and minus to zoom, R to rotate, and H or V to flip.",
  selection:
    "Use the arrow keys to move the crop, Alt with the arrow keys to resize it, plus and minus to zoom, R to rotate, and H or V to flip.",
};

/**
 * The focusable surface that takes pointers, the wheel and the keyboard, and clips the media. Give
 * it a size. Its padding insets the frame or the workspace.
 */
const CropperViewport = ({
  wheelZoom = true,
  children,
  className,
  style,
  render,
  ref,
  ...props
}: CropperViewportProps) => {
  const controller = useCropperContext("Cropper.Viewport");
  const { descriptionId, setViewport } = controller;
  const { disabled, mode } = controller.state;
  const [element, setElement] = React.useState<HTMLDivElement | null>(null);
  const gestures = useCropperGestures(controller);
  useCropperWheel(element, controller, wheelZoom);

  // oxlint-disable-next-line sonarjs/no-inconsistent-returns -- an effect returns its cleanup, or nothing.
  React.useLayoutEffect(() => {
    if (element === null) {
      return;
    }

    const update = () => {
      setViewport(measure(element));
    };

    update();

    if (!("ResizeObserver" in window)) {
      return;
    }

    const observer = new ResizeObserver(update);
    observer.observe(element);

    // oxlint-disable-next-line typescript/consistent-return -- the effect's cleanup.
    return () => {
      observer.disconnect();
    };
  }, [element, setViewport]);

  const state = getPartState(controller);

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        "aria-describedby": descriptionId,
        "aria-disabled": disabled || undefined,
        "aria-label": "Crop image",
        "aria-roledescription": "image cropper",
        children: (
          <>
            {children}
            {controller.descriptions === 0 ? (
              // oxlint-disable-next-line shadcn/no-inline-styles -- the headless package ships no stylesheet.
              <span id={descriptionId} style={visuallyHidden}>
                {INSTRUCTIONS[mode]}
              </span>
            ) : null}
          </>
        ),
        role: "application",
        style: {
          overflow: "hidden",
          position: "relative",
          touchAction: "none",
          userSelect: "none",
        },
        tabIndex: disabled ? -1 : 0,
        ...gestures,
      },
      { ...props, ...resolveLook(className, style, state) }
    ),
    ref: [setElement, ref ?? null],
    render,
    state,
  });
};

// Media

const mediaStyle = ({
  state,
  scene,
}: CropperController): React.CSSProperties => {
  const base: React.CSSProperties = {
    left: "50%",
    maxHeight: "none",
    maxWidth: "none",
    position: "absolute",
    top: "50%",
    visibility: state.ready ? undefined : "hidden",
  };

  if (scene === null) {
    return base;
  }

  const { media, bounds, camera, value } = scene;
  const x = (bounds.width / 2 - camera.x) * camera.scale;
  const y = (bounds.height / 2 - camera.y) * camera.scale;
  const scaleX = value.flipX ? -camera.scale : camera.scale;
  const scaleY = value.flipY ? -camera.scale : camera.scale;

  return {
    ...base,
    height: media.height,
    transform: `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${value.rotation}deg) scale(${scaleX}, ${scaleY})`,
    width: media.width,
    willChange: "transform",
  };
};

type CropperImageProps = PartProps<"img", CropperPartState>;

/** The image being cropped. */
const CropperImage = ({
  className,
  style,
  render,
  ref,
  onLoad,
  ...props
}: CropperImageProps) => {
  const controller = useCropperContext("Cropper.Image");
  const { setMedia } = controller;
  const [element, setElement] = React.useState<HTMLImageElement | null>(null);

  const read = React.useCallback(
    (image: HTMLImageElement) => {
      if (image.naturalWidth > 0) {
        setMedia(
          image,
          { height: image.naturalHeight, width: image.naturalWidth },
          image.getAttribute("src")
        );
      }
    },
    [setMedia]
  );

  // An image that loaded before hydration, or came from the cache, sends no `load`.
  React.useLayoutEffect(() => {
    if (element?.complete === true) {
      read(element);
    }
  }, [element, read]);

  React.useLayoutEffect(
    () => () => {
      setMedia(null, null, null);
    },
    [setMedia]
  );

  const state = getPartState(controller);

  return useRender({
    defaultTagName: "img",
    props: mergeProps<"img">(
      {
        alt: "",
        draggable: false,
        onLoad: (event) => {
          read(event.currentTarget);
        },
        style: mediaStyle(controller),
      },
      { ...props, onLoad, ...resolveLook(className, style, state) }
    ),
    ref: [setElement, ref ?? null],
    render,
    state,
  });
};

type CropperVideoProps = PartProps<"video", CropperPartState>;

/** A video whose current frame is cropped. Plays muted on a loop unless told otherwise. */
const CropperVideo = ({
  className,
  style,
  render,
  ref,
  onLoadedMetadata,
  ...props
}: CropperVideoProps) => {
  const controller = useCropperContext("Cropper.Video");
  const { setMedia } = controller;
  const [element, setElement] = React.useState<HTMLVideoElement | null>(null);

  const read = React.useCallback(
    (video: HTMLVideoElement) => {
      if (video.videoWidth > 0) {
        setMedia(
          video,
          { height: video.videoHeight, width: video.videoWidth },
          video.currentSrc || video.getAttribute("src")
        );
      }
    },
    [setMedia]
  );

  React.useLayoutEffect(() => {
    if (element && element.readyState >= 1) {
      read(element);
    }
  }, [element, read]);

  React.useLayoutEffect(
    () => () => {
      setMedia(null, null, null);
    },
    [setMedia]
  );

  const state = getPartState(controller);

  return useRender({
    defaultTagName: "video",
    props: mergeProps<"video">(
      {
        "aria-hidden": true,
        autoPlay: true,
        loop: true,
        muted: true,
        onLoadedMetadata: (event) => {
          read(event.currentTarget);
        },
        playsInline: true,
        style: mediaStyle(controller),
      },
      { ...props, onLoadedMetadata, ...resolveLook(className, style, state) }
    ),
    ref: [setElement, ref ?? null],
    render,
    state,
  });
};

// Overlays

type CropperFrameProps = PartProps<"div", CropperPartState>;

/**
 * The fixed crop window. The media moves and zooms under it. Takes its shape from the root's
 * `aspectRatio`, or fills the viewport. Children draw guides over it.
 */
const CropperFrame = ({
  className,
  style,
  render,
  ref,
  ...props
}: CropperFrameProps) => {
  const controller = useCropperContext("Cropper.Frame");
  const { scene } = controller;
  const state = getPartState(controller);

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        "aria-hidden": true,
        style: {
          height: scene?.box.height,
          left: "50%",
          pointerEvents: "none",
          position: "absolute",
          top: "50%",
          transform: "translate(-50%, -50%)",
          visibility: scene === null ? "hidden" : undefined,
          width: scene?.box.width,
        },
      },
      { ...props, ...resolveLook(className, style, state) }
    ),
    ref,
    render,
    state,
  });
};

const handleOffset = (
  position: CropperHandlePosition,
  start: string,
  end: string
) => {
  if (position.includes(start)) {
    return "0%";
  }

  return position.includes(end) ? "100%" : "50%";
};

interface CropperHandleProps extends PartProps<"div", CropperPartState> {
  /** Which corner or edge it drags. */
  position: CropperHandlePosition;
}

/**
 * One resize handle of a selection, centred on its corner or edge. For pointers only: the keyboard
 * resizes from the viewport.
 */
const CropperHandle = ({
  position,
  className,
  style,
  render,
  ref,
  ...props
}: CropperHandleProps) => {
  const controller = useCropperContext("Cropper.Handle");
  const state = getPartState(controller);

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        "aria-hidden": true,
        style: {
          left: handleOffset(position, "w", "e"),
          position: "absolute",
          top: handleOffset(position, "n", "s"),
          touchAction: "none",
          transform: "translate(-50%, -50%)",
        },
      },
      {
        ...props,
        ...resolveLook(className, style, state),
        ...dataAttributes({
          "data-cropper-handle": position,
          "data-position": position,
        }),
      }
    ),
    ref,
    render,
    state,
  });
};

/** All eight handles. Takes the props every one of them gets. */
const CropperHandles = (
  props: Omit<CropperHandleProps, "position">
): React.ReactNode =>
  HANDLE_POSITIONS.map((position) => (
    <CropperHandle key={position} position={position} {...props} />
  ));

type CropperSelectionProps = PartProps<"div", CropperPartState>;

/**
 * The crop box that is dragged and resized over the media. Has all eight handles unless given
 * children, which then decide what is inside.
 */
const CropperSelection = ({
  children,
  className,
  style,
  render,
  ref,
  ...props
}: CropperSelectionProps) => {
  const controller = useCropperContext("Cropper.Selection");
  const { scene, registerSelection } = controller;
  const state = getPartState(controller);

  React.useLayoutEffect(() => registerSelection(), [registerSelection]);

  const box =
    scene?.mode === "selection"
      ? {
          height: scene.box.height,
          left: `calc(50% + ${scene.box.x}px)`,
          top: `calc(50% + ${scene.box.y}px)`,
          width: scene.box.width,
        }
      : { visibility: "hidden" as const };

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        "aria-hidden": true,
        children: children ?? <CropperHandles />,
        style: { position: "absolute", touchAction: "none", ...box },
      },
      {
        ...props,
        ...resolveLook(className, style, state),
        ...dataAttributes({ "data-cropper-selection": "" }),
      }
    ),
    ref,
    render,
    state,
  });
};

type CropperDescriptionProps = PartProps<"span", CropperPartState>;

/** Instructions for screen readers, in place of the default ones. Hidden unless restyled. */
const CropperDescription = ({
  className,
  style,
  render,
  ref,
  ...props
}: CropperDescriptionProps) => {
  const controller = useCropperContext("Cropper.Description");
  const { descriptionId, registerDescription } = controller;
  const state = getPartState(controller);

  React.useLayoutEffect(() => registerDescription(), [registerDescription]);

  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      { id: descriptionId, style: visuallyHidden },
      { ...props, ...resolveLook(className, style, state) }
    ),
    ref,
    render,
    state,
  });
};

// Controls

type CropperButtonProps = PartProps<"button", CropperPartState>;

const useCropperButton = (
  part: string,
  label: string,
  act: (controller: CropperController) => void,
  { className, style, render, ref, ...props }: CropperButtonProps
) => {
  const controller = useCropperContext(part);
  const { disabled, readOnly, ready } = controller.state;
  const state = getPartState(controller);

  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        "aria-label": label,
        disabled: disabled || readOnly || !ready,
        onClick: () => {
          act(controller);
        },
        type: "button",
      },
      { ...props, ...resolveLook(className, style, state) }
    ),
    ref,
    render,
    state,
  });
};

interface CropperRotateProps extends CropperButtonProps {
  /** @default "clockwise" */
  direction?: "clockwise" | "counterclockwise";
}

/** A button that turns the media a quarter turn. */
const CropperRotate = ({
  direction = "clockwise",
  ...props
}: CropperRotateProps) =>
  useCropperButton(
    "Cropper.Rotate",
    `Rotate ${direction}`,
    ({ actions }) => {
      actions.rotate(direction === "clockwise" ? 90 : -90);
    },
    props
  );

interface CropperFlipProps extends CropperButtonProps {
  /** `"x"` swaps left and right, `"y"` top and bottom. */
  axis: "x" | "y";
}

/** A button that mirrors the media. */
const CropperFlip = ({ axis, ...props }: CropperFlipProps) =>
  useCropperButton(
    "Cropper.Flip",
    axis === "x" ? "Flip horizontally" : "Flip vertically",
    ({ actions }) => {
      actions.flip(axis);
    },
    props
  );

/** A button that goes back to the crop shown at first. */
const CropperReset = (props: CropperButtonProps) =>
  useCropperButton(
    "Cropper.Reset",
    "Reset crop",
    ({ actions }) => {
      actions.reset();
    },
    props
  );

export {
  CropperDescription,
  CropperFlip,
  CropperFrame,
  CropperHandle,
  CropperHandles,
  CropperImage,
  CropperReset,
  CropperRoot,
  CropperRotate,
  CropperSelection,
  CropperVideo,
  CropperViewport,
};

export type {
  CropperDescriptionProps,
  CropperFlipProps,
  CropperFrameProps,
  CropperHandleProps,
  CropperImageProps,
  CropperPartState,
  CropperButtonProps,
  CropperRootProps,
  CropperRootState,
  CropperRotateProps,
  CropperSelectionProps,
  CropperVideoProps,
  CropperViewportProps,
  CropperViewportState,
};
