import {
  Cropper as CropperPrimitive,
  SelectionCropper as SelectionCropperPrimitive,
  useCropper,
} from "@erbium-ui/react/cropper";
import type {
  CropperButtonProps,
  CropperDescriptionProps,
  CropperFlipProps,
  CropperFrameProps,
  CropperHandleProps,
  CropperImageProps,
  CropperRootProps,
  CropperRotateProps,
  CropperSelectionProps,
  SelectionCropperRootProps,
  CropperVideoProps,
  CropperViewportProps,
} from "@erbium-ui/react/cropper";
import * as React from "react";

import { skeletonBlock, skeletonIgnore } from "#lib/skeleton-hints";
import { cn } from "#lib/utils";

import { Button } from "./button";
import { Icon } from "./icon";
import { Slider } from "./slider";

/** The primitive's props with a plain `className`, which `cn` can merge. */
type Styled<Props> = Omit<Props, "className"> & { className?: string };

/**
 * Crops an image or a video frame to a fixed window the media pans and zooms under, such as an
 * avatar or a cover. Behavior comes from `@erbium-ui/react/cropper`.
 */
const Cropper = ({ className, ...props }: Styled<CropperRootProps>) => (
  <CropperPrimitive.Root
    data-slot="cropper"
    className={cn("flex w-full flex-col gap-related", className)}
    {...props}
  />
);

/** Crops to a box that is moved and resized over the media. Takes the same parts as `Cropper`. */
const SelectionCropper = ({
  className,
  ...props
}: Styled<SelectionCropperRootProps>) => (
  <SelectionCropperPrimitive.Root
    data-slot="cropper"
    className={cn("flex w-full flex-col gap-related", className)}
    {...props}
  />
);

/** The surface that takes input. Its padding insets the frame or the workspace. */
const CropperViewport = ({
  className,
  ...props
}: Styled<CropperViewportProps>) => (
  <CropperPrimitive.Viewport
    data-slot="cropper-viewport"
    {...skeletonBlock}
    className={cn(
      "h-80 w-full cursor-grab overscroll-contain rounded-lg bg-muted p-4 ring-focus-halo-strong outline-hidden [-webkit-touch-callout:none] focus-visible:ring-3 data-dragging:cursor-grabbing data-readonly:cursor-default data-disabled:pointer-events-none data-disabled:opacity-50",
      className
    )}
    {...props}
  />
);

const CropperImage = (props: CropperImageProps) => (
  <CropperPrimitive.Image data-slot="cropper-image" {...props} />
);

const CropperVideo = (props: CropperVideoProps) => (
  <CropperPrimitive.Video data-slot="cropper-video" {...props} />
);

/** Rule-of-thirds guides, shown while the crop is being changed. */
const CropperGrid = ({ className, ...props }: React.ComponentProps<"span">) => (
  <span
    aria-hidden="true"
    data-slot="cropper-grid"
    className={cn(
      "pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] opacity-0 transition-opacity [corner-shape:inherit] group-data-dragging/cropper-crop:opacity-100 motion-reduce:transition-none",
      className
    )}
    {...props}
  >
    <span className="absolute inset-x-0 top-1/3 h-1/3 border-y border-ring" />
    <span className="absolute inset-y-0 left-1/3 w-1/3 border-x border-ring" />
  </span>
);

/* The edge is the brand ring colour over a dimmed surround. */
const cropClassName =
  "group/cropper-crop rounded-md border-2 border-ring shadow-[0_0_0_100vmax] shadow-black/50";

/** The fixed crop window. Add `rounded-full` for a round crop. */
const CropperFrame = ({
  className,
  children,
  ...props
}: Styled<CropperFrameProps>) => (
  <CropperPrimitive.Frame
    data-slot="cropper-frame"
    {...skeletonIgnore}
    className={cn(cropClassName, className)}
    {...props}
  >
    {children ?? <CropperGrid />}
  </CropperPrimitive.Frame>
);

/*
 * Every mark sits flush with the border's outer edge and is 4px thick, twice the border, so it
 * reads as a deliberate grip: brackets on the corners, short pills on the edges. The mark is
 * `before`; `after` is the larger area to grab, 44px for a finger. The global squircle does not
 * reach pseudo-elements, so the mark takes the corner shape by hand.
 */
const handleClassName = cn(
  "size-3 before:absolute before:border-ring before:[corner-shape:inherit] after:absolute after:-inset-2 data-readonly:hidden pointer-coarse:after:-inset-4",
  "data-[position=nw]:cursor-nwse-resize data-[position=nw]:before:top-1/2 data-[position=nw]:before:left-1/2 data-[position=nw]:before:-mt-0.5 data-[position=nw]:before:-ml-0.5 data-[position=nw]:before:size-4 data-[position=nw]:before:rounded-tl-md data-[position=nw]:before:border-t-4 data-[position=nw]:before:border-l-4",
  "data-[position=ne]:cursor-nesw-resize data-[position=ne]:before:top-1/2 data-[position=ne]:before:right-1/2 data-[position=ne]:before:-mt-0.5 data-[position=ne]:before:-mr-0.5 data-[position=ne]:before:size-4 data-[position=ne]:before:rounded-tr-md data-[position=ne]:before:border-t-4 data-[position=ne]:before:border-r-4",
  "data-[position=se]:cursor-nwse-resize data-[position=se]:before:right-1/2 data-[position=se]:before:bottom-1/2 data-[position=se]:before:-mr-0.5 data-[position=se]:before:-mb-0.5 data-[position=se]:before:size-4 data-[position=se]:before:rounded-br-md data-[position=se]:before:border-r-4 data-[position=se]:before:border-b-4",
  "data-[position=sw]:cursor-nesw-resize data-[position=sw]:before:bottom-1/2 data-[position=sw]:before:left-1/2 data-[position=sw]:before:-mb-0.5 data-[position=sw]:before:-ml-0.5 data-[position=sw]:before:size-4 data-[position=sw]:before:rounded-bl-md data-[position=sw]:before:border-b-4 data-[position=sw]:before:border-l-4",
  "data-[position=n]:cursor-ns-resize data-[position=n]:before:top-1/2 data-[position=n]:before:left-1/2 data-[position=n]:before:-mt-0.5 data-[position=n]:before:-ml-3 data-[position=n]:before:h-1 data-[position=n]:before:w-6 data-[position=n]:before:rounded-full data-[position=n]:before:bg-ring data-[position=s]:cursor-ns-resize data-[position=s]:before:top-1/2 data-[position=s]:before:left-1/2 data-[position=s]:before:-mt-0.5 data-[position=s]:before:-ml-3 data-[position=s]:before:h-1 data-[position=s]:before:w-6 data-[position=s]:before:rounded-full data-[position=s]:before:bg-ring",
  "data-[position=e]:cursor-ew-resize data-[position=e]:before:top-1/2 data-[position=e]:before:left-1/2 data-[position=e]:before:-mt-3 data-[position=e]:before:-ml-0.5 data-[position=e]:before:h-6 data-[position=e]:before:w-1 data-[position=e]:before:rounded-full data-[position=e]:before:bg-ring data-[position=w]:cursor-ew-resize data-[position=w]:before:top-1/2 data-[position=w]:before:left-1/2 data-[position=w]:before:-mt-3 data-[position=w]:before:-ml-0.5 data-[position=w]:before:h-6 data-[position=w]:before:w-1 data-[position=w]:before:rounded-full data-[position=w]:before:bg-ring"
);

const CropperHandle = ({ className, ...props }: Styled<CropperHandleProps>) => (
  <SelectionCropperPrimitive.Handle
    data-slot="cropper-handle"
    className={cn(handleClassName, className)}
    {...props}
  />
);

/** All eight handles. */
const CropperHandles = ({
  className,
  ...props
}: Omit<Styled<CropperHandleProps>, "position">) => (
  <SelectionCropperPrimitive.Handles
    data-slot="cropper-handle"
    className={cn(handleClassName, className)}
    {...props}
  />
);

/** The crop box that is moved and resized. Children replace the guides and handles. */
const CropperSelection = ({
  className,
  children,
  ...props
}: Styled<CropperSelectionProps>) => (
  <SelectionCropperPrimitive.Selection
    data-slot="cropper-selection"
    {...skeletonIgnore}
    className={cn(
      cropClassName,
      "cursor-move data-readonly:cursor-default",
      className
    )}
    {...props}
  >
    {children ?? (
      <>
        <CropperGrid />
        <CropperHandles />
      </>
    )}
  </SelectionCropperPrimitive.Selection>
);

const CropperDescription = (props: CropperDescriptionProps) => (
  <CropperPrimitive.Description data-slot="cropper-description" {...props} />
);

const controlButton = <Button variant="ghost" size="icon-sm" />;

/** Turns a quarter turn. */
const CropperRotate = ({
  direction = "clockwise",
  children,
  ...props
}: Styled<CropperRotateProps>) => (
  <CropperPrimitive.Rotate
    data-slot="cropper-rotate"
    direction={direction}
    render={controlButton}
    {...props}
  >
    {children ?? (
      <Icon name={direction === "clockwise" ? "rotate-cw" : "rotate-ccw"} />
    )}
  </CropperPrimitive.Rotate>
);

/** Mirrors the media. */
const CropperFlip = ({
  axis,
  children,
  ...props
}: Styled<CropperFlipProps>) => (
  <CropperPrimitive.Flip
    data-slot="cropper-flip"
    axis={axis}
    render={controlButton}
    {...props}
  >
    {children ?? (
      <Icon
        name="arrow-up-down"
        className={axis === "x" ? "rotate-90" : undefined}
      />
    )}
  </CropperPrimitive.Flip>
);

/** Goes back to the crop shown at first. */
const CropperReset = ({ children, ...props }: Styled<CropperButtonProps>) => (
  <CropperPrimitive.Reset
    data-slot="cropper-reset"
    render={controlButton}
    {...props}
  >
    {children ?? <Icon name="refresh-ccw" />}
  </CropperPrimitive.Reset>
);

const toNumber = (value: number | readonly number[]) => [value].flat()[0] ?? 1;

/** How much one press of a zoom button magnifies. */
const ZOOM_STEP = 1.2;

interface CropperZoomProps extends Omit<
  React.ComponentProps<"div">,
  "children"
> {
  /** Names the zoom out button. @default "Zoom out" */
  zoomOutLabel?: string;
  /** Names the zoom in button. @default "Zoom in" */
  zoomInLabel?: string;
}

/**
 * Zoom out, a slider and zoom in: the crop's zoom in a frame, the workspace's around a selection.
 */
const CropperZoom = ({
  className,
  "aria-label": label = "Zoom",
  zoomOutLabel = "Zoom out",
  zoomInLabel = "Zoom in",
  ...props
}: CropperZoomProps) => {
  const { state, actions } = useCropper();
  const labelId = React.useId();

  // A read-only frame cannot change its crop; a selection's workspace still zooms.
  const disabled =
    state.disabled ||
    !state.ready ||
    (state.readOnly && state.mode === "frame");

  return (
    <div
      data-slot="cropper-zoom"
      className={cn("flex min-w-40 flex-1 items-center gap-tight", className)}
      {...props}
    >
      <span id={labelId} className="sr-only">
        {label}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={zoomOutLabel}
        // Reaching a limit must not drop keyboard focus.
        focusableWhenDisabled
        disabled={disabled || state.zoom <= state.minZoom}
        onClick={() => {
          actions.setZoom(state.zoom / ZOOM_STEP);
        }}
      >
        <Icon name="zoom-out" />
      </Button>
      <Slider
        aria-labelledby={labelId}
        min={state.minZoom}
        max={state.maxZoom}
        step={0.01}
        value={state.zoom}
        disabled={disabled}
        onValueChange={(value) => {
          actions.setZoom(toNumber(value), { commit: false });
        }}
        onValueCommitted={(value) => {
          actions.setZoom(toNumber(value));
        }}
      />
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={zoomInLabel}
        focusableWhenDisabled
        disabled={disabled || state.zoom >= state.maxZoom}
        onClick={() => {
          actions.setZoom(state.zoom * ZOOM_STEP);
        }}
      >
        <Icon name="zoom-in" />
      </Button>
    </div>
  );
};

/** Zoom, rotate, flip and reset in a row. Children replace them, to keep only some. */
const CropperControls = ({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="cropper-controls"
    className={cn("flex flex-wrap items-center gap-tight", className)}
    {...props}
  >
    {children ?? (
      <>
        <CropperZoom />
        <CropperRotate direction="counterclockwise" />
        <CropperRotate />
        <CropperFlip axis="x" />
        <CropperFlip axis="y" />
        <CropperReset />
      </>
    )}
  </div>
);

export {
  Cropper,
  CropperControls,
  CropperDescription,
  CropperFlip,
  CropperFrame,
  CropperGrid,
  CropperHandle,
  CropperHandles,
  CropperImage,
  CropperReset,
  CropperRotate,
  CropperSelection,
  CropperVideo,
  CropperViewport,
  CropperZoom,
  SelectionCropper,
};

export {
  getCroppedBlob,
  getCroppedCanvas,
  useCropper,
} from "@erbium-ui/react/cropper";

export type {
  CropperActions,
  CropperCrop,
  CropperState,
  CropperValue,
} from "@erbium-ui/react/cropper";
