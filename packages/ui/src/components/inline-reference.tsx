import type * as React from "react";

import { cn } from "#lib/utils";

import { Chip, ChipLabel, ChipMedia } from "./chip";
import type { ChipProps } from "./chip";

/** What the host can say about a referenced resource right now. */
type InlineReferenceState =
  | "ready"
  | "loading"
  | "unavailable"
  | "denied"
  | "failed";

/** Inline mentions keep their own preview instead of opening a second tooltip. */
const InlineReference = ({
  className,
  state = "ready",
  media,
  children,
  ...props
}: Omit<ChipProps, "variant" | "size" | "radius"> & {
  state?: InlineReferenceState;
  media?: React.ReactNode;
}) => (
  <Chip
    data-slot="inline-reference"
    data-state={state}
    data-not-typeset=""
    variant="soft"
    size="xs"
    className={cn(
      "mx-px min-h-0 gap-joined rounded-sm px-1 align-baseline text-control [--chip-media:1em]",
      "data-[state=loading]:shimmer",
      "data-[state=denied]:bg-muted data-[state=denied]:text-muted-foreground data-[state=unavailable]:bg-muted data-[state=unavailable]:text-muted-foreground",
      "data-[state=failed]:bg-error/10 data-[state=failed]:text-error",
      "data-selected:outline-2 data-selected:outline-offset-1 data-selected:outline-ring data-selected:outline-solid",
      "[button&]:cursor-default [button&]:hover:bg-current/15 [button&]:data-popup-open:bg-current/15",
      className
    )}
    {...props}
  >
    {media !== undefined && media !== null && <ChipMedia>{media}</ChipMedia>}
    {/* The label supplies the inline flex baseline even when a thumbnail comes first. */}
    <ChipLabel className="self-baseline" tooltip={false}>
      {children}
    </ChipLabel>
  </Chip>
);

/** The preview of a referenced resource, sized for a hover card or popover. */
const InlineReferencePreview = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="inline-reference-preview"
    className={cn("flex w-52 max-w-full flex-col gap-related", className)}
    {...props}
  />
);

/* The card supplies the only rim around the image. Its box is fixed, so loading, failing or swapping the image never
   moves the card. Text without an image centers in it. */
const InlineReferencePreviewMedia = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="inline-reference-preview-media"
    className={cn(
      "relative isolate flex aspect-4/3 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground [&_svg:not([class*='size-'])]:size-5 *:[img]:absolute *:[img]:inset-0 *:[img]:size-full *:[img]:object-cover",
      className
    )}
    {...props}
  />
);

/* The name over the image's lower edge. A scrim from the theme's overlay base keeps it readable
   over any picture, in either theme. */
const InlineReferencePreviewLabel = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  <span
    data-slot="inline-reference-preview-label"
    className={cn(
      "dark absolute inset-x-0 bottom-0 z-10 truncate media-scrim px-2 pt-8 pb-1.5 text-caption font-medium text-foreground subpixel-antialiased",
      className
    )}
    {...props}
  />
);

/** A compact row of host actions under the preview. */
const InlineReferencePreviewActions = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="inline-reference-preview-actions"
    className={cn("flex items-center justify-end gap-related", className)}
    {...props}
  />
);

export {
  InlineReference,
  InlineReferencePreview,
  InlineReferencePreviewActions,
  InlineReferencePreviewLabel,
  InlineReferencePreviewMedia,
};

export type { InlineReferenceState };
