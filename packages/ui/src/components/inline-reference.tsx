import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type * as React from "react";

import { cn } from "#lib/utils";

/** What the host can say about a referenced resource right now. */
type InlineReferenceState =
  | "ready"
  | "loading"
  | "unavailable"
  | "denied"
  | "failed";

/* A mention set in running text. It keeps the line's height and baseline: the tint sits behind
   the glyphs with horizontal padding only, and clones across a line break. */
const inlineReferenceClassName = cn(
  "rounded-sm bg-accent-selected [box-decoration-break:clone] px-0.5 font-medium text-link",
  "transition-colors duration-150 motion-reduce:transition-none",
  "data-[state=loading]:shimmer",
  "data-[state=denied]:bg-muted data-[state=denied]:text-muted-foreground data-[state=unavailable]:bg-muted data-[state=unavailable]:text-muted-foreground",
  "data-[state=failed]:bg-error/10 data-[state=failed]:text-error",
  // Rendered as a button, it is still text: no button box, and press and open states tint it.
  // The selected node in an editor.
  "data-selected:outline-2 data-selected:outline-offset-1 data-selected:outline-ring data-selected:outline-solid",
  "[button&]:cursor-default [button&]:align-baseline [button&]:hover:bg-accent-pressed [button&]:data-popup-open:bg-accent-pressed"
);

/** Inline text for a referenced resource. Render it as a trigger with `render`. */
const InlineReference = ({
  className,
  state = "ready",
  render,
  ...props
}: useRender.ComponentProps<"span"> & { state?: InlineReferenceState }) =>
  useRender({
    render,
    defaultTagName: "span",
    props: mergeProps<"span">(
      { className: cn(inlineReferenceClassName, className) },
      props
    ),
    state: { slot: "inline-reference", state },
  });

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

/* The image inset in the card. Its box is fixed, so loading, failing or swapping the image never
   moves the card. Text without an image centers in it. */
const InlineReferencePreviewMedia = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="inline-reference-preview-media"
    className={cn(
      "image-hairline relative isolate flex aspect-4/3 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground [&_svg:not([class*='size-'])]:size-5 *:[img]:absolute *:[img]:inset-0 *:[img]:size-full *:[img]:object-cover",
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
      "dark absolute inset-x-0 bottom-0 z-10 truncate bg-linear-to-t from-overlay-base/70 to-transparent px-2 pt-5 pb-1.5 text-caption font-medium text-foreground subpixel-antialiased",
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
