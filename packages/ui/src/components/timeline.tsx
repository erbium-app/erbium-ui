import * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { Timeline as TimelinePrimitive } from "@erbium-ui/react/timeline";
import type { TimelineInterval } from "@erbium-ui/react/timeline";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { skeletonBlock, skeletonKnown } from "../lib/skeleton-hints";
import { cn } from "../lib/utils";

type TimelineSize = "default" | "tall" | "stacked";

type TimelineTone = "neutral" | "info" | "success" | "warning" | "error";

/*
 * A row's height, its bar's height and the bar's place from the top. Spans, milestones and
 * captions all read them, so a row's size moves everything together.
 */
const sizes: Record<TimelineSize, string> = {
  default:
    "[--timeline-row-size:--spacing(9.5)] [--timeline-span-radius:calc(var(--radius)*0.4)] [--timeline-span-size:--spacing(4)] [--timeline-span-top:calc((var(--timeline-row-size)-var(--timeline-span-size))/2)]",
  // Room for a caption above the bar and another below it.
  stacked:
    "[--timeline-row-size:--spacing(24)] [--timeline-span-radius:calc(var(--radius)*0.6)] [--timeline-span-size:--spacing(7)] [--timeline-span-top:--spacing(8)]",
  // A bar with room for a name inside it.
  tall: "[--timeline-row-size:--spacing(11)] [--timeline-span-radius:calc(var(--radius)*0.6)] [--timeline-span-size:--spacing(7)] [--timeline-span-top:calc((var(--timeline-row-size)-var(--timeline-span-size))/2)]",
};

/*
 * One tone colours a span, a milestone or a line. Neutral is the text colour laid on thinly; the
 * others are laid on heavier, so a bar that needs attention stands out from the rest.
 */
const strong =
  "[--timeline-divider:30%] [--timeline-fill:30%] [--timeline-frame:18%] [--timeline-pattern:var(--timeline-tone)]";

const tones: Record<TimelineTone, string> = {
  error: cn(strong, "[--timeline-tone:var(--error)]"),
  info: cn(strong, "[--timeline-tone:var(--info)]"),
  neutral:
    "[--timeline-divider:12%] [--timeline-fill:16%] [--timeline-frame:8%] [--timeline-pattern:var(--muted-foreground)] [--timeline-tone:var(--foreground)]",
  success: cn(strong, "[--timeline-tone:var(--success)]"),
  warning: cn(strong, "[--timeline-tone:var(--warning)]"),
};

const columns =
  "grid grid-cols-[var(--timeline-label-size)_var(--timeline-track-length,minmax(0,1fr))]";

/**
 * The time axis: it holds the range and the scale. `unitSize` sets pixels per `unit` (a day by
 * default) and the viewport scrolls; without it the range fits the width. Set
 * `--timeline-label-width` for the column of row headers, and `--timeline-surface` to the surface
 * it sits on, which the pinned header and column are painted with.
 */
const Timeline = ({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof TimelinePrimitive.Root> & { size?: TimelineSize }) => (
  <TimelinePrimitive.Root
    data-slot="timeline"
    data-size={size}
    className={cn(
      "flex min-h-0 w-full min-w-0 flex-col text-control font-normal [--timeline-surface:var(--background)]",
      "[--timeline-label-size:0px] has-data-[slot=timeline-row-header]:[--timeline-label-size:var(--timeline-label-width,--spacing(40))] md:has-data-[slot=timeline-row-header]:[--timeline-label-size:var(--timeline-label-width,--spacing(68))]",
      sizes[size],
      className,
    )}
    {...props}
  />
);

/** The scrolling area. Give it an `aria-label`, and a height to pin the header over many rows. */
const TimelineViewport = ({
  className,
  children,
  ...props
}: React.ComponentProps<typeof TimelinePrimitive.Viewport>) => (
  <TimelinePrimitive.Viewport
    data-slot="timeline-viewport"
    className={cn(
      "relative min-h-0 w-full scrollbar-thin overflow-auto overscroll-x-contain outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
      className,
    )}
    {...props}
  >
    <div data-slot="timeline-content" className="relative isolate w-max min-w-full">
      {children}
    </div>
  </TimelinePrimitive.Viewport>
);

/** The pinned strip over the rows, holding the corner and the axis. */
const TimelineHeader = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="timeline-header"
    className={cn("sticky top-0 z-30 border-b bg-(--timeline-surface)", columns, className)}
    {...skeletonKnown}
    {...props}
  />
);

/** The cell over the row headers. */
const TimelineCorner = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="timeline-corner"
    className={cn(
      "sticky start-0 z-10 col-start-1 row-start-1 flex min-w-0 items-center overflow-hidden border-e bg-(--timeline-surface) px-4 text-muted-foreground",
      className,
    )}
    {...props}
  />
);

/** The header's track. Stack `TimelineTicks` in it, one per tier, with any pins. */
const TimelineAxis = ({
  className,
  ...props
}: React.ComponentProps<typeof TimelinePrimitive.Track>) => (
  <TimelinePrimitive.Track
    data-slot="timeline-axis"
    className={cn(
      // Clipped, so a label at the end of the range does not widen the scroll area.
      "col-start-2 row-start-1 flex min-h-9.5 min-w-0 flex-col justify-center overflow-x-clip py-(--timeline-axis-pad) select-none",
      // Two tiers of labels sit closer to the edges than one.
      "[--timeline-axis-pad:--spacing(2)] has-[>[data-slot=timeline-ticks]~[data-slot=timeline-ticks]]:[--timeline-axis-pad:--spacing(1)]",
      className,
    )}
    {...props}
  />
);

const tickFormats: Record<TimelineInterval, Intl.DateTimeFormatOptions> = {
  day: { day: "numeric" },
  hour: { hour: "numeric" },
  month: { month: "short" },
  quarter: { month: "short", year: "numeric" },
  week: { day: "numeric" },
  year: { year: "numeric" },
};

type TimelineTicksProps = Omit<React.ComponentProps<typeof TimelinePrimitive.Ticks>, "children"> & {
  className?: string;
  /** Centres each label on its time, in place of starting it there. */
  centered?: boolean;
  /** The language dates are written in. Pass it when rendering on a server. */
  locale?: Intl.LocalesArgument;
  /** `Intl` options for calendar labels. */
  dateFormat?: Intl.DateTimeFormatOptions;
  /** Writes a label, in place of the date. Needed for duration ticks. */
  format?: (time: number, index: number) => React.ReactNode;
};

/** January opens a year, which the month labels and gridlines mark. */
const startsYear = (interval: TimelineInterval | undefined, time: number) =>
  (interval === "month" || interval === "quarter") && new Date(time).getMonth() === 0;

/**
 * One tier of axis labels: calendar boundaries with `interval`, otherwise even durations. Left to
 * their own format, month labels name the year in place of January.
 */
const TimelineTicks = ({
  className,
  centered = false,
  locale,
  dateFormat,
  format,
  interval,
  ...props
}: TimelineTicksProps) => {
  const formatter = React.useMemo(
    () =>
      new Intl.DateTimeFormat(locale, dateFormat ?? (interval ? tickFormats[interval] : undefined)),
    [dateFormat, interval, locale],
  );

  const years = React.useMemo(() => new Intl.DateTimeFormat(locale, tickFormats.year), [locale]);

  const write = (time: number, index: number): React.ReactNode => {
    if (format) {
      return format(time, index);
    }

    return !dateFormat && startsYear(interval, time) ? years.format(time) : formatter.format(time);
  };

  return (
    <div data-slot="timeline-ticks" className={cn("relative h-5.5 shrink-0", className)}>
      <TimelinePrimitive.Ticks interval={interval} {...props}>
        {(time, index) => (
          <TimelinePrimitive.Mark
            time={time}
            className={cn(
              "inset-y-0 flex w-0 items-center",
              centered ? "justify-center" : "justify-start",
            )}
          >
            <span
              data-slot="timeline-tick"
              data-year-start={startsYear(interval, time) ? "" : undefined}
              className={cn(
                "shrink-0 text-metadata whitespace-nowrap text-muted-foreground tabular-nums data-year-start:text-foreground",
                !centered && "ms-2",
              )}
            >
              {write(time, index)}
            </span>
          </TimelinePrimitive.Mark>
        )}
      </TimelinePrimitive.Ticks>
    </div>
  );
};

/** The rows, as a list, with the grid and lines drawn behind and over them. */
const TimelineBody = ({ className, ...props }: React.ComponentProps<"ol">) => (
  <ol
    data-slot="timeline-body"
    className={cn("relative m-0 flex list-none flex-col p-0", className)}
    {...props}
  />
);

/* A sheet exactly over the tracks, so what it holds is placed in time like a row's content. */
const TimelineLayer = ({ className, ...props }: React.ComponentProps<"li">) => (
  <li
    aria-hidden="true"
    className={cn(
      "pointer-events-none absolute inset-y-0 start-(--timeline-label-size) w-[var(--timeline-track-length,calc(100%-var(--timeline-label-size)))]",
      className,
    )}
    {...props}
  />
);

/** Rules at calendar boundaries or duration ticks, behind the rows. A new year's is stronger. */
const TimelineGrid = ({
  className,
  interval,
  ...props
}: Omit<React.ComponentProps<typeof TimelinePrimitive.Ticks>, "children"> & {
  className?: string;
}) => (
  <TimelineLayer data-slot="timeline-grid" className="overflow-x-clip">
    <TimelinePrimitive.Ticks interval={interval} {...props}>
      {(time) => (
        <TimelinePrimitive.Mark
          time={time}
          className={cn(
            "inset-y-0 w-0 border-s border-border/60",
            startsYear(interval, time) && "border-border",
            className,
          )}
        />
      )}
    </TimelinePrimitive.Ticks>
  </TimelineLayer>
);

const timelineRowVariants = cva("group/row relative h-(--timeline-row-size)", {
  defaultVariants: { variant: "default" },
  variants: {
    variant: {
      default: "hover:bg-muted-hover data-selected:bg-muted",
      /** A heading over the rows that belong together. */
      group: "bg-muted-hover font-medium",
    },
  },
});

/** One row: an optional `TimelineRowHeader` and a `TimelineTrack`. */
const TimelineRow = ({
  className,
  variant,
  size,
  ...props
}: React.ComponentProps<"li"> &
  VariantProps<typeof timelineRowVariants> & { size?: TimelineSize }) => (
  <li
    data-slot="timeline-row"
    data-variant={variant ?? "default"}
    data-size={size}
    className={cn(columns, timelineRowVariants({ variant }), size && sizes[size], className)}
    {...props}
  />
);

/** The row's name, pinned to the start edge while the track scrolls. */
const TimelineRowHeader = ({
  className,
  depth = 0,
  style,
  ...props
}: React.ComponentProps<"div"> & {
  /** How far a child row is indented under its parent, as in a trace. */
  depth?: number;
}) => {
  // Custom properties are not in React's style type.
  const depthStyle: React.CSSProperties & Record<`--${string}`, number> = {
    "--timeline-depth": depth,
    ...style,
  };

  return (
    <div
      data-slot="timeline-row-header"
      className={cn(
        "sticky start-0 z-20 col-start-1 row-start-1 flex min-w-0 items-center gap-related border-e bg-(--timeline-surface) ps-[calc(--spacing(4)+var(--timeline-depth)*--spacing(4))] pe-4",
        // The surface stays opaque, with the row's own tint laid over it.
        "group-hover/row:bg-[linear-gradient(var(--muted-hover),var(--muted-hover))] group-data-[variant=group]/row:bg-[linear-gradient(var(--muted-hover),var(--muted-hover))] group-data-selected/row:bg-[linear-gradient(var(--muted),var(--muted))]",
        className,
      )}
      style={depthStyle}
      {...props}
    />
  );
};

const TimelineTrack = ({
  className,
  ...props
}: React.ComponentProps<typeof TimelinePrimitive.Track>) => (
  <TimelinePrimitive.Track
    data-slot="timeline-track"
    className={cn("col-start-2 row-start-1 min-w-0", className)}
    {...props}
  />
);

const timelineSpanVariants = cva(
  [
    "top-(--timeline-span-top) flex h-(--timeline-span-size) min-w-0.5 items-center rounded-(--timeline-span-radius) text-start text-foreground outline-none",
    // A segment that follows another stands 2px clear of it.
    "border-transparent bg-clip-padding [[data-slot=timeline-span]:not([data-variant=frame])+&]:rounded-s-[calc(var(--timeline-span-radius)+2px)] [[data-slot=timeline-span]:not([data-variant=frame])+&]:border-s-2",
    // A span cut by the range runs off it square.
    "data-clipped-end:rounded-e-none data-clipped-start:rounded-s-none",
    "[&:is(a,button)]:cursor-pointer [&:is(a,button)]:transition-[filter,box-shadow] [&:is(a,button)]:hover:brightness-95 dark:[&:is(a,button)]:hover:brightness-125",
    "focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring",
    "forced-colors:outline-1 forced-colors:outline-[CanvasText] forced-colors:outline-solid",
  ],
  {
    defaultVariants: { variant: "solid" },
    variants: {
      variant: {
        /** Upright bars: time that was held, such as a pause. */
        barred:
          "bg-[repeating-linear-gradient(90deg,color-mix(in_oklab,var(--timeline-pattern)_50%,transparent)_0_2px,transparent_2px_4px)]",
        /** Half strength: planned, or not yet begun. */
        faded:
          "bg-[color-mix(in_oklab,var(--timeline-tone)_calc(var(--timeline-fill)/2),transparent)]",
        /** A thin line standing off a run of segments, which holds them together. Goes first. */
        frame:
          "pointer-events-none before:absolute before:-inset-[3px] before:rounded-[calc(var(--timeline-span-radius)+3px)] before:border before:border-[color-mix(in_oklab,var(--timeline-tone)_var(--timeline-frame),transparent)]",
        /** A fill fading in: a forecast, or an overrun in the error tone. */
        projected:
          "bg-linear-to-r gradient-ease-in-out from-transparent to-[color-mix(in_oklab,var(--timeline-tone)_var(--timeline-fill),transparent)] rtl:bg-linear-to-l",
        solid: "bg-[color-mix(in_oklab,var(--timeline-tone)_var(--timeline-fill),transparent)]",
        /** Diagonal stripes: provisional time, such as a trial. A square tile keeps them even. */
        striped:
          "bg-[linear-gradient(135deg,color-mix(in_oklab,var(--timeline-pattern)_70%,transparent)_25%,transparent_25%_50%,color-mix(in_oklab,var(--timeline-pattern)_70%,transparent)_50%_75%,transparent_75%)] bg-size-[6px_6px]",
      },
    },
  },
);

/**
 * A stretch of time: a bar, or one segment of one. Leave `end` out while it is still going. Name
 * an interactive span with `aria-label`, including its dates, which sighted users read off the axis.
 */
const TimelineSpan = ({
  className,
  variant,
  tone = "neutral",
  ...props
}: React.ComponentProps<typeof TimelinePrimitive.Span> &
  VariantProps<typeof timelineSpanVariants> & { tone?: TimelineTone }) => (
  <TimelinePrimitive.Span
    data-slot="timeline-span"
    data-tone={tone}
    data-variant={variant ?? "solid"}
    className={cn(timelineSpanVariants({ variant }), tones[tone], className)}
    {...skeletonBlock}
    {...props}
  />
);

/** A short mark inside a span, where one cycle gives way to the next. */
const TimelineDivider = ({
  className,
  tone = "neutral",
  ...props
}: React.ComponentProps<typeof TimelinePrimitive.Mark> & { tone?: TimelineTone }) => (
  <TimelinePrimitive.Mark
    data-slot="timeline-divider"
    className={cn(
      "pointer-events-none top-[calc(var(--timeline-span-top)+var(--timeline-span-size)*0.3)] flex h-[calc(var(--timeline-span-size)*0.4)] w-0 justify-center",
      tones[tone],
    )}
    {...props}
  >
    <span
      className={cn(
        "w-0.5 shrink-0 rounded-full bg-[color-mix(in_oklab,var(--timeline-tone)_var(--timeline-divider),transparent)]",
        className,
      )}
    />
  </TimelinePrimitive.Mark>
);

/** How much of a span is done, from 0 to 1, filled from its start. Say the figure in its label. */
const TimelineProgress = ({
  className,
  value,
  style,
  ...props
}: React.ComponentProps<"span"> & { value: number }) => (
  <span
    data-slot="timeline-progress"
    aria-hidden="true"
    data-full={value >= 1 ? "" : undefined}
    className={cn(
      "pointer-events-none absolute inset-y-0 start-0 rounded-s-[inherit] bg-[color-mix(in_oklab,var(--timeline-tone)_var(--timeline-fill),transparent)] data-full:rounded-e-[inherit]",
      className,
    )}
    style={{ width: `${Math.min(1, Math.max(0, value)) * 100}%`, ...style }}
    {...props}
  />
);

/** Text inside a span. It stays in view while the start of its span is scrolled past. */
const TimelineSpanLabel = ({ className, ...props }: React.ComponentProps<"span">) => (
  <span
    data-slot="timeline-span-label"
    className={cn(
      "sticky start-(--timeline-label-size) flex w-max max-w-none items-center gap-related px-2.5 whitespace-nowrap [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
      className,
    )}
    {...props}
  />
);

/** A moment in a row, level with its bar. Holds a `TimelineDiamond` unless given its own mark. */
const TimelineMilestone = ({
  className,
  children,
  tone = "neutral",
  ...props
}: React.ComponentProps<typeof TimelinePrimitive.Mark> & { tone?: TimelineTone }) => (
  <TimelinePrimitive.Mark
    data-slot="timeline-milestone"
    className={cn(
      "top-(--timeline-span-top) z-10 flex h-(--timeline-span-size) w-0 items-center justify-center",
      tones[tone],
      className,
    )}
    {...props}
  >
    {children ?? <TimelineDiamond />}
  </TimelinePrimitive.Mark>
);

/**
 * The milestone's shape. Render it as a button, with a name, to open a card about the milestone.
 */
const TimelineDiamond = ({ className, render, ...props }: useRender.ComponentProps<"span">) =>
  useRender({
    render,
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        children: (
          <span
            aria-hidden="true"
            className="size-2.5 rotate-45 rounded-[2px] bg-(--timeline-tone) in-data-[size=compact]:size-2"
          />
        ),
        className: cn(
          "touch-target relative flex size-5 shrink-0 items-center justify-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring [&:is(a,button)]:cursor-pointer",
          className,
        ),
      },
      props,
    ),
    state: { slot: "timeline-diamond" },
  });

const timelineCaptionVariants = cva("pointer-events-none flex w-0 items-center", {
  defaultVariants: { side: "after" },
  variants: {
    side: {
      above: "top-0 h-(--timeline-span-top) justify-start",
      after: "top-(--timeline-span-top) h-(--timeline-span-size) justify-start *:ms-3.5",
      before: "top-(--timeline-span-top) h-(--timeline-span-size) justify-end *:me-3.5",
      below:
        "top-[calc(var(--timeline-span-top)+var(--timeline-span-size))] h-[calc(var(--timeline-row-size)-var(--timeline-span-top)-var(--timeline-span-size))] justify-center",
    },
  },
});

/**
 * Text placed at a time, beside the bar: a date before it, an outcome after it, a title above its
 * start or a milestone's name below.
 */
const TimelineCaption = ({
  className,
  children,
  side,
  ...props
}: React.ComponentProps<typeof TimelinePrimitive.Mark> &
  VariantProps<typeof timelineCaptionVariants>) => (
  <TimelinePrimitive.Mark
    data-slot="timeline-caption"
    className={cn(timelineCaptionVariants({ side }))}
    {...props}
  >
    <span
      className={cn(
        "flex shrink-0 items-center gap-related text-metadata whitespace-nowrap text-muted-foreground tabular-nums [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
    >
      {children}
    </span>
  </TimelinePrimitive.Mark>
);

/** A rule through every row at one time, such as the present. Pair it with a `TimelinePin`. */
const TimelineLine = ({
  className,
  tone = "neutral",
  ...props
}: React.ComponentProps<typeof TimelinePrimitive.Mark> & { tone?: TimelineTone }) => (
  <TimelineLayer className="z-10">
    <TimelinePrimitive.Mark
      data-slot="timeline-line"
      className={cn("inset-y-0 w-0 border-s border-(--timeline-tone)", tones[tone], className)}
      {...props}
    />
  </TimelineLayer>
);

// Level with the lowest tier of ticks.
const pinTick = "bottom-(--timeline-axis-pad) flex h-5.5 w-0 items-center justify-center";

const pinLabel =
  "z-10 flex h-full shrink-0 items-center justify-center rounded-md px-2 text-metadata ring-4 ring-(--timeline-surface) whitespace-nowrap tabular-nums forced-colors:border";

/** A label on the axis at one time: the head of a `TimelineLine`. */
const TimelinePin = ({
  className,
  children,
  tone = "neutral",
  ...props
}: React.ComponentProps<typeof TimelinePrimitive.Mark> & { tone?: TimelineTone }) => (
  <TimelinePrimitive.Mark data-slot="timeline-pin" className={cn(pinTick, tones[tone])} {...props}>
    <span className={cn(pinLabel, "min-w-13 bg-(--timeline-tone) text-background", className)}>
      {children}
    </span>
  </TimelinePrimitive.Mark>
);

/** A rule through the rows under the pointer. Goes in `TimelineBody`. */
const TimelineCursor = ({ className }: { className?: string }) => (
  <TimelineLayer className="z-10">
    <TimelinePrimitive.Cursor
      data-slot="timeline-cursor"
      className={cn("inset-y-0 w-0 border-s border-input", className)}
    />
  </TimelineLayer>
);

/** The date under the pointer, on the axis. Goes in `TimelineAxis`. */
const TimelineCursorPin = ({
  className,
  locale,
  dateFormat,
  format,
}: {
  className?: string;
  locale?: Intl.LocalesArgument;
  dateFormat?: Intl.DateTimeFormatOptions;
  /** Writes the label, in place of the date. */
  format?: (time: number) => React.ReactNode;
}) => {
  const formatter = React.useMemo(
    () => new Intl.DateTimeFormat(locale, dateFormat ?? { day: "numeric", month: "short" }),
    [dateFormat, locale],
  );

  return (
    <TimelinePrimitive.Cursor data-slot="timeline-cursor-pin" className={cn(pinTick, "z-20")}>
      {(time) => (
        <span className={cn(pinLabel, "bg-muted text-foreground", className)}>
          {format ? format(time) : formatter.format(time)}
        </span>
      )}
    </TimelinePrimitive.Cursor>
  );
};

export {
  Timeline,
  TimelineAxis,
  TimelineBody,
  TimelineCaption,
  TimelineCorner,
  TimelineCursor,
  TimelineCursorPin,
  TimelineDiamond,
  TimelineDivider,
  TimelineGrid,
  TimelineHeader,
  TimelineLine,
  TimelineMilestone,
  TimelinePin,
  TimelineProgress,
  TimelineRow,
  TimelineRowHeader,
  TimelineSpan,
  TimelineSpanLabel,
  TimelineTicks,
  TimelineTrack,
  TimelineViewport,
  timelineSpanVariants,
};

export type { TimelineSize, TimelineTone };
