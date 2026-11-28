import * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { skeletonBlock } from "../lib/skeleton-hints";
import { cn } from "../lib/utils";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible";
import { Icon } from "./icon";

type ActivityStatus = "complete" | "current" | "upcoming";

type ActivityTone = "neutral" | "info" | "success" | "warning" | "error";

/* Each tone sets the icon's disc, its colour and the dot. Every item sets all of them. */
const tones: Record<ActivityTone, string> = {
  error:
    "[--activity-disc:var(--error-soft)] [--activity-dot:var(--error)] [--activity-icon:var(--error)] [--activity-next:var(--error)]",
  info: "[--activity-disc:var(--info-soft)] [--activity-dot:var(--info)] [--activity-icon:var(--info)] [--activity-next:var(--info)]",
  neutral:
    "[--activity-disc:var(--muted)] [--activity-dot:var(--foreground)] [--activity-icon:var(--foreground)] [--activity-next:var(--info)]",
  success:
    "[--activity-disc:var(--success-soft)] [--activity-dot:var(--success)] [--activity-icon:var(--success)] [--activity-next:var(--success)]",
  warning:
    "[--activity-disc:var(--warning-soft)] [--activity-dot:var(--warning)] [--activity-icon:var(--warning)] [--activity-next:var(--warning)]",
};

/* The two looks are sets of variables, so a feed nested in another takes its own. */
const variants = {
  plain:
    "gap-1 [--activity-align:center] [--activity-gap:0px] [--activity-icon-top:0px] [--activity-pad-bottom:--spacing(2)] [--activity-pad-top:--spacing(2)] [--activity-pad-x:--spacing(3)] [--activity-rail:0px] [--activity-wrap:nowrap]",
  rail: "[--activity-align:flex-start] [--activity-gap:--spacing(1)] [--activity-icon-top:--spacing(1.5)] [--activity-pad-bottom:--spacing(6)] [--activity-pad-top:0px] [--activity-pad-x:0px] [--activity-rail:--spacing(0.5)] [--activity-wrap:normal]",
};

/**
 * Events in order, as a list. `plain` is a log of rows with an icon each; `rail` joins the marks
 * with a line, for steps and histories that read as one thread.
 */
const ActivityFeed = ({
  className,
  variant = "plain",
  ...props
}: React.ComponentProps<"ol"> & { variant?: keyof typeof variants }) => (
  <ol
    data-slot="activity-feed"
    data-variant={variant}
    className={cn(
      "m-0 flex w-full min-w-0 list-none flex-col p-0 text-control font-normal",
      "[--activity-content-top:0px] [--activity-mark-offset:0px] [--activity-mark:--spacing(8)]",
      variants[variant],
      className,
    )}
    {...props}
  />
);

/* The rail runs from under one mark to just above the next, centred on the mark's column. */
const rail =
  "before:absolute before:start-[calc(var(--activity-pad-x)+var(--activity-mark)/2)] before:top-[calc(var(--activity-pad-top)+var(--activity-mark-offset)+var(--activity-mark)+--spacing(1))] before:bottom-0 before:w-(--activity-rail) before:-translate-x-1/2 before:bg-border rtl:before:translate-x-1/2";

/**
 * One event: an `ActivityFeedIndicator` beside an `ActivityFeedContent`. `status` places it in a
 * process, and `tone` colours its mark.
 */
const ActivityFeedItem = ({
  className,
  status = "complete",
  tone = "neutral",
  ...props
}: React.ComponentProps<"li"> & { status?: ActivityStatus; tone?: ActivityTone }) => (
  <li
    data-slot="activity-feed-item"
    data-status={status}
    data-tone={tone}
    aria-current={status === "current" ? "step" : undefined}
    className={cn(
      "group/activity relative flex [align-items:var(--activity-align)] gap-3 rounded-md px-(--activity-pad-x) pt-(--activity-pad-top) pb-(--activity-pad-bottom) has-[>[data-slot=activity-feed-content]>*>*>[data-slot=activity-feed-link]]:hover:bg-muted-hover",
      // A dot is small, and sits level with the title. An icon's disc centres the title on itself.
      "has-[>[data-variant=dot]]:[--activity-mark-offset:--spacing(1)] has-[>[data-variant=dot]]:[--activity-mark:--spacing(3)] has-[>[data-variant=icon]]:[--activity-content-top:var(--activity-icon-top)]",
      rail,
      "last:before:hidden [[data-variant=rail]>&:last-child]:pb-0",
      tones[tone],
      className,
    )}
    {...props}
  />
);

/** The event's mark: an icon in a disc, or a `dot`. Decorative, so say its meaning in the text. */
const ActivityFeedIndicator = ({
  className,
  children,
  variant = "icon",
  ...props
}: React.ComponentProps<"span"> & { variant?: "dot" | "icon" }) => (
  <span
    data-slot="activity-feed-indicator"
    data-variant={variant}
    aria-hidden="true"
    className="mt-(--activity-mark-offset) flex size-(--activity-mark) shrink-0 items-center justify-center"
    {...skeletonBlock}
    {...props}
  >
    <span
      className={cn(
        "flex size-full items-center justify-center rounded-full [&_svg:not([class*='size-'])]:size-3.5",
        variant === "icon" &&
          "bg-(--activity-disc) text-(--activity-icon) group-data-[status=upcoming]/activity:border group-data-[status=upcoming]/activity:border-dashed group-data-[status=upcoming]/activity:bg-transparent",
        // A done step is filled, the current one tinted, and one to come hollow.
        variant === "dot" &&
          "bg-(--activity-dot) group-data-[status=current]/activity:bg-(--activity-next)/35 group-data-[status=upcoming]/activity:border-2 group-data-[status=upcoming]/activity:border-input group-data-[status=upcoming]/activity:bg-transparent forced-colors:border",
        className,
      )}
    >
      {children}
    </span>
  </span>
);

const ActivityFeedContent = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="activity-feed-content"
    className={cn(
      "flex min-w-0 flex-1 flex-col gap-(--activity-gap) pt-(--activity-content-top)",
      className,
    )}
    {...props}
  />
);

/** The line with the title, and the time at its end. */
const ActivityFeedHeader = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="activity-feed-header"
    className={cn("flex min-w-0 items-baseline gap-3", className)}
    {...props}
  />
);

const ActivityFeedTitle = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="activity-feed-title"
    className={cn(
      "min-w-0 overflow-hidden font-medium wrap-break-word text-ellipsis [white-space:var(--activity-wrap)] group-data-[status=upcoming]/activity:text-muted-foreground",
      className,
    )}
    {...props}
  />
);

/**
 * A link in the title that makes the whole row its target. Keep other controls out of such a row,
 * or lift them above it with `relative z-10`.
 */
const ActivityFeedLink = ({ className, render, ...props }: useRender.ComponentProps<"a">) =>
  useRender({
    render,
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn(
          "rounded-sm outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset",
          className,
        ),
      },
      props,
    ),
    state: { slot: "activity-feed-link" },
  });

/**
 * When it happened, or how long it took: at the end of the header, or on its own line under the
 * title. `render` it as a live relative time.
 */
const ActivityFeedTime = ({ className, render, ...props }: useRender.ComponentProps<"span">) =>
  useRender({
    render,
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(
          "relative z-10 shrink-0 self-start text-metadata whitespace-nowrap text-muted-foreground tabular-nums [[data-slot=activity-feed-content]>&]:font-medium [[data-slot=activity-feed-header]>&]:ms-auto [[data-slot=activity-feed-header]>&]:self-auto",
          className,
        ),
      },
      props,
    ),
    state: { slot: "activity-feed-time" },
  });

const ActivityFeedDescription = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="activity-feed-description"
    className={cn(
      "min-w-0 overflow-hidden text-metadata wrap-break-word text-ellipsis [white-space:var(--activity-wrap)] text-muted-foreground",
      // Only a step that is late reads as an error in words; a past event's mark says enough.
      "[[data-status=current][data-tone=error]>[data-slot=activity-feed-content]>&]:text-error",
      className,
    )}
    {...props}
  />
);

/** A run of minor events behind one row. Group them with `foldTimelineItems`. */
const ActivityFeedFold = ({ className, ...props }: React.ComponentProps<typeof Collapsible>) => (
  <Collapsible
    data-slot="activity-feed-fold"
    render={<li />}
    className={cn("flex flex-col", className)}
    {...props}
  />
);

const ActivityFeedFoldTrigger = ({
  className,
  children,
  ...props
}: React.ComponentProps<typeof CollapsibleTrigger>) => (
  <CollapsibleTrigger
    data-slot="activity-feed-fold-trigger"
    className={cn(
      "relative flex w-full items-center gap-3 rounded-md px-(--activity-pad-x) py-2 text-start text-muted-foreground outline-none hover:bg-muted-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
      // The rail goes on past a closed fold only when something follows it.
      rail,
      "before:hidden data-panel-open:before:block [li:not(:last-child)>&]:before:block",
      className,
    )}
    {...props}
  >
    <span className="flex h-5 w-(--activity-mark) shrink-0 items-center justify-center">
      <Icon
        name="chevron-right"
        className="size-3.5 transition-transform group-data-panel-open/disclosure:rotate-90 motion-reduce:transition-none rtl:-scale-x-100"
      />
    </span>
    {children}
  </CollapsibleTrigger>
);

/** The folded events. */
const ActivityFeedFoldContent = ({
  children,
  ...props
}: React.ComponentProps<typeof CollapsibleContent>) => (
  <CollapsibleContent data-slot="activity-feed-fold-content" {...props}>
    <ol className="m-0 mb-1 flex list-none flex-col gap-1 border-b p-0 pb-1 [[data-slot=activity-feed-fold]:not(:last-child)_&>li:last-child]:before:block">
      {children}
    </ol>
  </CollapsibleContent>
);

export {
  ActivityFeed,
  ActivityFeedContent,
  ActivityFeedDescription,
  ActivityFeedFold,
  ActivityFeedFoldContent,
  ActivityFeedFoldTrigger,
  ActivityFeedHeader,
  ActivityFeedIndicator,
  ActivityFeedItem,
  ActivityFeedLink,
  ActivityFeedTime,
  ActivityFeedTitle,
};

export type { ActivityStatus, ActivityTone };
