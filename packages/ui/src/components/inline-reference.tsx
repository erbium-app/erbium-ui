import type * as React from "react";

import { ActivityBeam } from "#blocks/border-beam";
import { cn } from "#lib/utils";

import { Chip, ChipLabel, ChipMedia, ChipRemove, ChipTrigger } from "./chip";
import type { ChipProps } from "./chip";

/** What the host can say about a referenced resource right now. */
type InlineReferenceState =
  | "ready"
  | "loading"
  | "unavailable"
  | "denied"
  | "failed";

/*
 * A resource in running text: in a draft, every attached file and mention, and in a sent
 * message, the same. It is a raised control surface, so the beam that laps it while it uploads
 * reads clearly, and a row of text never shifts as its state changes. A failed upload shows its
 * own action, such as Retry, after the name. `trigger` is the button that holds the picture and
 * the name, so the remove button beside it stays its own control. Inline mentions keep their own preview instead of
 * opening a second tooltip.
 */
const InlineReference = ({
  className,
  state = "ready",
  media,
  trigger,
  action,
  onRemove,
  removeTabIndex,
  children,
  ...props
}: Omit<ChipProps, "variant" | "size"> & {
  state?: InlineReferenceState;
  media?: React.ReactNode;
  /** The button that opens the resource. Without it the chip is plain text. */
  trigger?: React.ReactElement;
  /** A control after the name, such as Retry for a failed upload. */
  action?: React.ReactNode;
  /** Called by the remove button, which shows on hover. Without it there is none. */
  onRemove?: () => void;
  removeTabIndex?: number;
}) => {
  const content = (
    <>
      {media !== undefined && media !== null && <ChipMedia>{media}</ChipMedia>}
      {/* The label supplies the inline flex baseline even when a thumbnail comes first. */}
      <ChipLabel
        className="self-baseline group-data-[state=loading]/chip:shimmer"
        tooltip={false}
      >
        {children}
      </ChipLabel>
    </>
  );

  return (
    <Chip
      data-slot="inline-reference"
      data-state={state}
      data-not-typeset=""
      variant="outline"
      size="xs"
      className={cn(
        "relative mx-px min-h-0 gap-joined px-1.5 py-px align-baseline text-control [--chip-media:1.25em]",
        "data-[state=denied]:text-muted-foreground data-[state=unavailable]:text-muted-foreground",
        "data-[state=failed]:surface-tint-error-soft data-[state=failed]:text-error-soft-foreground",
        "data-selected:outline-2 data-selected:outline-offset-1 data-selected:outline-ring data-selected:outline-solid",
        // Where the remove button is always shown, it sits close to the end.
        "not-hover-capable:has-data-[slot=chip-remove]:pe-0.5",
        "has-data-popup-open:bg-accent has-data-[slot=chip-trigger]:hover:bg-accent",
        className
      )}
      {...props}
    >
      {trigger ? (
        <ChipTrigger
          render={trigger}
          className="cursor-default gap-joined px-1.5"
        >
          {content}
        </ChipTrigger>
      ) : (
        content
      )}
      {action}
      {onRemove && (
        // The negative margin keeps the line's height where the button is always shown.
        <ChipRemove
          visibility="hover"
          tabIndex={removeTabIndex}
          className="-my-1"
          onClick={onRemove}
        />
      )}
      <ActivityBeam active={state === "loading"} />
    </Chip>
  );
};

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

/* The start of a text file under its name, in place of an image. Its box is fixed too, and the
   text fades out where it is cut. */
const InlineReferencePreviewText = ({
  label,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { label: React.ReactNode }) => (
  <div
    data-slot="inline-reference-preview-text"
    className={cn("flex aspect-4/3 flex-col gap-tight p-3", className)}
    {...props}
  >
    <span className="truncate text-caption font-medium text-foreground">
      {label}
    </span>
    <div
      dir="auto"
      className="min-h-0 flex-1 overflow-hidden mask-b-from-60% text-start text-metadata wrap-anywhere whitespace-pre-wrap text-muted-foreground"
    >
      {children}
    </div>
  </div>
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
  InlineReferencePreviewText,
};

export type { InlineReferenceState };
