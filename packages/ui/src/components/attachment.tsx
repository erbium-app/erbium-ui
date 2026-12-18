import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";

import { BorderBeam } from "#blocks/border-beam";
import { notchBadgeClassName } from "#classes/notch";
import { useEventListener } from "#hooks/use-event-listener";
import { animateLayout } from "#lib/animate-layout";
import { cn } from "#lib/utils";

import { Button } from "./button";
import { Icon } from "./icon";
import { ScrollArea } from "./scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { TruncateMiddle } from "./truncate";

/* A raised panel in one of two shapes, chosen by what it holds. With AttachmentContent it is a
   card: media, then the name and a status line. With media alone it is a square tile the height
   of a card, so tiles and cards line up in one row; styles/attachment.css lays the tile out.
   The trigger is a sibling overlay, so the root paints its hover, press, and focus through the
   surface tokens. Focus uses an arbitrary variant because those sort last, so the ring beats the
   error rim. The size sets the padding and radius as variables: the notched outline draws its
   corners from the radius. The corner remove badge and its notch live in styles/notch.css. The
   transition leaves out box-shadow because the shadow also repaints the tint, which has to change
   with the face. */
const attachmentVariants = cva(
  "group/attachment relative flex w-fit max-w-full min-w-40 shrink-0 items-center rounded-(--attachment-radius) surface-panel px-(--attachment-px) py-(--attachment-py) text-card-foreground transition-[color,background-color,border-shape,--notch-reveal] duration-150 has-[>[data-slot=attachment-trigger]]:hover:[--surface-tint:var(--accent)] has-[>[data-slot=attachment-trigger]:active]:[--surface-tint:var(--accent-pressed)] data-[state=error]:[--surface-rim:color-mix(in_oklab,var(--error)_30%,transparent)] motion-reduce:transition-none [&:has(>[data-slot=attachment-trigger]:focus-visible)]:[--surface-rim:var(--ring)]",
  {
    variants: {
      size: {
        default:
          "gap-related text-caption [--attachment-px:--spacing(2)] [--attachment-py:--spacing(2)] [--attachment-radius:var(--radius-xl)] [--attachment-tile-size:--spacing(14)] has-data-[slot=attachment-content]:[--attachment-px:--spacing(2.5)]",
        sm: "gap-related text-metadata [--attachment-px:--spacing(1.5)] [--attachment-py:--spacing(1.5)] [--attachment-radius:var(--radius-xl)] [--attachment-tile-size:--spacing(11)] has-data-[slot=attachment-content]:[--attachment-px:--spacing(2)]",
        xs: "gap-tight text-metadata [--attachment-px:--spacing(1)] [--attachment-py:--spacing(1)] [--attachment-radius:var(--radius-lg)] [--attachment-tile-size:--spacing(9)] has-data-[slot=attachment-content]:[--attachment-px:--spacing(1.5)]",
      },
    },
  }
);

type AttachmentState = "uploading" | "processing" | "error" | "done";

/* While a file uploads, a beam laps the rim. It fades where it is once the upload settles, and
   is never mounted for an attachment that was always done. */
const AttachmentBeam = ({ state }: { state: AttachmentState }) => {
  const active = state === "uploading" || state === "processing";
  const [shown, setShown] = React.useState(active);

  if (active && !shown) {
    setShown(true);
  }

  return shown ? (
    <BorderBeam effect="orbit" playback={active ? "loop" : "stopped"} />
  ) : null;
};

const Attachment = ({
  className,
  state = "done",
  size = "default",
  tooltip,
  children,
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof attachmentVariants> & {
    state?: AttachmentState;
    /**
     * Shown on hover: a tile's file name and, while it uploads, a second line with its status.
     * Pointers that cannot hover never see it, so keep it to what the tile's label already says.
     */
    tooltip?: React.ReactNode;
  }) => {
  const root = (
    <div
      data-slot="attachment"
      data-notch="surface"
      data-state={state}
      data-size={size}
      className={cn(attachmentVariants({ size }), className)}
      {...props}
    >
      {children}
      <AttachmentBeam state={state} />
    </div>
  );

  // Below the tile, so it never covers the remove badge on the top corner.
  return tooltip === undefined ? (
    root
  ) : (
    <Tooltip>
      <TooltipTrigger render={root} />
      <TooltipContent side="bottom" className="flex-col items-start gap-0">
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
};

/* Image media dims until its upload is done. In a tile the media fills the panel; the rules live
   in styles/attachment.css so they also cover media wrapped in a trigger. */
const attachmentMediaVariants = cva(
  "relative flex aspect-square w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-foreground transition-opacity duration-150 group-data-[size=sm]/attachment:w-8 group-data-[size=xs]/attachment:w-7 group-data-[size=xs]/attachment:rounded-md group-data-[state=error]/attachment:bg-error/10 group-data-[state=error]/attachment:text-error motion-reduce:transition-none [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 group-data-[size=xs]/attachment:[&_svg:not([class*='size-'])]:size-3.5",
  {
    defaultVariants: {
      variant: "icon",
    },
    variants: {
      variant: {
        icon: "",
        image:
          "image-hairline opacity-60 group-data-[state=done]/attachment:opacity-100 *:[img]:size-full *:[img]:rounded-[inherit] *:[img]:object-cover",
      },
    },
  }
);

const AttachmentMedia = ({
  className,
  variant = "icon",
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof attachmentMediaVariants>) => (
  <div
    data-slot="attachment-media"
    data-variant={variant}
    className={cn(attachmentMediaVariants({ variant }), className)}
    {...props}
  />
);

const AttachmentContent = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="attachment-content"
    className={cn("max-w-full min-w-0 flex-1", className)}
    {...props}
  />
);

/* The name is cut in its middle, so a file's extension stays in view, and the whole name shows
   on hover while it is cut. */
const AttachmentTitle = ({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & { children: string }) => (
  <TruncateMiddle
    data-slot="attachment-title"
    text={children}
    tooltip={{ side: "bottom" }}
    className={cn(
      "max-w-full min-w-0 font-medium group-data-[state=processing]/attachment:shimmer group-data-[state=uploading]/attachment:shimmer",
      className
    )}
    {...props}
  />
);

const AttachmentDescription = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  <span
    data-slot="attachment-description"
    className={cn(
      "mt-0.5 block max-w-full min-w-0 truncate text-metadata text-muted-foreground group-data-[state=error]/attachment:text-error",
      className
    )}
    {...props}
  />
);

/* In a card the actions sit at the inline end. In a tile they sit over the media's centre, as
   styles/attachment.css places them. */
const AttachmentActions = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="attachment-actions"
    className={cn("relative z-20 flex shrink-0 items-center", className)}
    {...props}
  />
);

const AttachmentAction = ({
  className,
  variant,
  size = "icon-xs",
  ...props
}: React.ComponentProps<typeof Button>) => (
  <Button
    data-slot="attachment-action"
    variant={variant ?? "ghost"}
    size={size}
    className={cn(className)}
    {...props}
  />
);

/* Empty, the trigger is an overlay over the whole card. Wrapping AttachmentMedia, it takes the
   media's place, so a trigger that morphs from its own box (LightboxTrigger) morphs from the
   media, and a stretched ::before still makes the whole card its hit area. Actions and the
   remove badge stack above either way. Wrapping, it matches the media's radius, which the
   morph reads. */
const AttachmentTrigger = ({
  className,
  render,
  type,
  ...props
}: useRender.ComponentProps<"button">) =>
  useRender({
    render,
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          "shrink-0 outline-none not-empty:rounded-lg group-data-[size=xs]/attachment:not-empty:rounded-md not-empty:before:absolute not-empty:before:inset-0 not-empty:before:z-10 empty:absolute empty:inset-0 empty:z-10",
          className
        ),
        type: render ? type : (type ?? "button"),
      },
      props
    ),
    state: {
      slot: "attachment-trigger",
    },
  });

/* A round control that straddles the top-end corner. The card is notched around it, like an
   avatar badge, and it shows on hover or focus, or always where there is no hover. */
const AttachmentRemove = ({
  className,
  render,
  type,
  children,
  ...props
}: useRender.ComponentProps<"button">) =>
  useRender({
    render,
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        children: children ?? <Icon name="x" />,
        className: cn(notchBadgeClassName, className),
        type: render ? type : (type ?? "button"),
      },
      props
    ),
    state: {
      notch: "badge",
      slot: "attachment-remove",
    },
  });

// Attachments scale in and out as they are added and removed.
const animateAttachments = animateLayout({ items: "pop" });

// A vertical wheel can move the strip, but native horizontal gestures, zoom
// and scrolling beyond either end still belong to the browser.
const scrollAttachments = (event: WheelEvent) => {
  const viewport = event.currentTarget;

  if (
    !(viewport instanceof HTMLElement) ||
    event.defaultPrevented ||
    !event.cancelable
  ) {
    return;
  }

  if (event.ctrlKey || event.shiftKey || event.deltaX !== 0 || !event.deltaY) {
    return;
  }

  const max = viewport.scrollWidth - viewport.clientWidth;
  const position = Math.abs(viewport.scrollLeft);

  if (max <= 0 || (event.deltaY < 0 ? position <= 0 : position >= max - 0.5)) {
    return;
  }

  const style = getComputedStyle(viewport);
  let distance = event.deltaY;

  if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
    distance *= Number(style.lineHeight.replace("px", "")) || 16;
  } else if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
    distance *= viewport.clientWidth;
  }

  event.preventDefault();
  viewport.scrollLeft += style.direction === "rtl" ? -distance : distance;
};

/* A scroller clips at its edges, and a card's rim and shadow draw outside its box. The content
   is padded to make room for them, and the negative margin gives the sides back, so the cards
   still line up with what is around the group. */
const AttachmentGroup = ({
  ref,
  className,
  children,
  ...props
}: React.ComponentProps<"div">) => {
  const viewport = React.useRef<HTMLDivElement>(null);
  const mergedRef = useMergedRefs(viewport, ref);
  useEventListener(() => viewport.current, "wheel", scrollAttachments);

  return (
    <ScrollArea
      className="-mx-1 min-w-0"
      fade="horizontal"
      orientation="horizontal"
      viewportRole="group"
      scrollbarVisibility="hover"
      viewportClassName="overflow-y-hidden!"
      contentRef={animateAttachments}
      viewportRender={
        <div
          data-slot="attachment-group"
          ref={mergedRef}
          className={cn(
            "snap-x snap-proximity scroll-px-1 overscroll-x-contain",
            className
          )}
          {...props}
        />
      }
      contentClassName="flex w-max min-w-full gap-related p-1 pb-2 has-data-[slot=attachment-remove]:pt-2 has-data-[slot=attachment-remove]:pe-2 *:data-[slot=attachment]:flex-none *:data-[slot=attachment]:snap-start"
    >
      {children}
    </ScrollArea>
  );
};

export {
  Attachment,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentContent,
  AttachmentTitle,
  AttachmentDescription,
  AttachmentActions,
  AttachmentAction,
  AttachmentTrigger,
  AttachmentRemove,
};
