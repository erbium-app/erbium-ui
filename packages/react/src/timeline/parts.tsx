import * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { dataFlag, missingContext } from "../internal/dom";
import {
  getCalendarTicks,
  getDurationTicks,
  getTimelinePosition,
  getTimelineRange,
  getTimelineSpan,
  getTimelineTime,
  isInTimelineRange,
  TIMELINE_DAY,
  toTimelineTime,
} from "./core";
import type { TimelineInterval, TimelineRange, TimelineSpanPosition, TimelineTime } from "./core";

/** Where a time lands in the visible part of the track: 0 is its start edge, 1 its end edge. */
type TimelineAlign = "start" | "center" | "end" | number;

interface TimelineScrollOptions {
  /** Defaults to `"center"`. */
  align?: TimelineAlign | undefined;
  /** Defaults to `"instant"`. */
  behavior?: ScrollBehavior | undefined;
}

interface TimelineActions {
  /** Scrolls the viewport so that a time lands at `align`. */
  scrollToTime: (time: TimelineTime, options?: TimelineScrollOptions) => void;
}

interface TimelineContextValue extends TimelineActions {
  range: TimelineRange;
  /** The track's width in pixels when `unitSize` sets it, otherwise it fills the viewport. */
  trackLength: number | undefined;
  /** The scrolling element, once `Timeline.Viewport` has mounted. */
  viewport: HTMLElement | null;
  /** The time under a pointer, or `null` when the pointer is off the visible track. */
  getTimeAt: (clientX: number) => number | null;
}

const TimelineContext = React.createContext<
  (TimelineContextValue & { setViewport: (viewport: HTMLElement | null) => void }) | null
>(null);

const useTimelineContext = (part: string) =>
  React.use(TimelineContext) ?? missingContext(part, "<Timeline.Root>");

/** The surrounding timeline's range, scrolling and pointer math. */
const useTimeline = (): TimelineContextValue => useTimelineContext("useTimeline");

// Geometry

const alignFractions = { center: 0.5, end: 1, start: 0 } as const;

const toFraction = (align: TimelineAlign) =>
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- `TimelineAlign` is a name or a number by contract; this reads which of the two it is.
  typeof align === "number" ? align : alignFractions[align];

/**
 * The first track's place in the viewport. `inset` is what stands before the track, such as a
 * sticky column of row labels, and `scrolled` counts from the start edge in either direction.
 */
const measureTrack = (viewport: HTMLElement) => {
  const track = viewport.querySelector("[data-timeline-track]");

  if (!track) {
    return null;
  }

  const rtl = getComputedStyle(viewport).direction === "rtl";
  const trackBox = track.getBoundingClientRect();
  const viewportBox = viewport.getBoundingClientRect();
  const scrolled = Math.abs(viewport.scrollLeft);

  const inset =
    (rtl ? viewportBox.right - trackBox.right : trackBox.left - viewportBox.left) + scrolled;

  const length = trackBox.width;
  const visible = viewport.clientWidth - inset;

  return length > 0 && visible > 0
    ? { inset, length, rtl, scrolled, trackBox, viewportBox, visible }
    : null;
};

const percent = (fraction: number) => `${fraction * 100}%`;

// Root

type TimelineRootProps = useRender.ComponentProps<"div"> & {
  /** The first moment the timeline draws. */
  start: TimelineTime;
  /** The last moment the timeline draws. */
  end: TimelineTime;
  /**
   * Gives the track a fixed scale: pixels for each `unit` of time. The viewport scrolls over it.
   * Leave it out to fit the whole range into the width available.
   */
  unitSize?: number | undefined;
  /** The stretch of time `unitSize` is measured in, in milliseconds. Defaults to a day. */
  unit?: number | undefined;
  /** The time scrolled into view on mount. */
  initialTime?: TimelineTime | undefined;
  /** Where `initialTime` lands. Defaults to `"center"`. */
  initialAlign?: TimelineAlign | undefined;
  /** Scrolls the timeline from outside the root. */
  actionsRef?: React.Ref<TimelineActions> | undefined;
};

/**
 * Holds the range and the scale. Sets `--timeline-track-length` when `unitSize` does. A change of
 * range or scale keeps the time at the middle of the view where it is.
 */
const TimelineRoot = ({
  start,
  end,
  unitSize,
  unit = TIMELINE_DAY,
  initialTime,
  initialAlign = "center",
  actionsRef,
  render,
  ...props
}: TimelineRootProps) => {
  const from = toTimelineTime(start);
  const to = toTimelineTime(end);
  const range = React.useMemo(() => getTimelineRange(from, to), [from, to]);

  const trackLength =
    unitSize === undefined ? undefined : ((range.end - range.start) / unit) * unitSize;

  const [viewport, setViewport] = React.useState<HTMLElement | null>(null);
  // The time at the middle of the view, which survives a change of range or scale.
  const anchorRef = React.useRef<number | null>(null);
  // Where the last restore landed. Not the user's doing, so it leaves the anchor alone: a view
  // stopped short by an end of the track would otherwise lose its time.
  const restoredRef = React.useRef<number | null>(null);
  const initialRef = React.useRef({ align: initialAlign, time: initialTime });

  const scrollToTime = React.useCallback(
    (
      time: TimelineTime,
      { align = "center", behavior = "instant" }: TimelineScrollOptions = {},
    ) => {
      const metrics = viewport ? measureTrack(viewport) : null;

      if (!viewport || !metrics) {
        return;
      }

      const offset = Math.max(
        0,
        getTimelinePosition(range, time) * metrics.length - toFraction(align) * metrics.visible,
      );

      viewport.scrollTo({ behavior, left: metrics.rtl ? -offset : offset });
    },
    [range, viewport],
  );

  const readAnchor = React.useCallback(() => {
    if (!viewport || viewport.scrollLeft === restoredRef.current) {
      return;
    }

    restoredRef.current = null;

    const metrics = measureTrack(viewport);

    // A track that fits has no scroll position to read, so the last one is kept for the next zoom.
    if (metrics && metrics.length > metrics.visible) {
      anchorRef.current = getTimelineTime(
        range,
        (metrics.scrolled + metrics.visible / 2) / metrics.length,
      );
    }
  }, [range, viewport]);

  // Before paint, so a new scale is never shown at the old scroll offset.
  React.useLayoutEffect(() => {
    if (anchorRef.current === null) {
      const { align, time } = initialRef.current;

      if (time !== undefined) {
        scrollToTime(time, { align });
      }

      readAnchor();
    } else {
      scrollToTime(anchorRef.current);
      restoredRef.current = viewport?.scrollLeft ?? null;
    }

    // oxlint-disable-next-line github/prefer-observers -- the scroll offset itself is what is read; no observer reports it.
    viewport?.addEventListener("scroll", readAnchor);

    return () => viewport?.removeEventListener("scroll", readAnchor);
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- a new track length moves every time in the DOM, so the anchor is restored when it changes.
  }, [readAnchor, scrollToTime, trackLength, viewport]);

  const getTimeAt = React.useCallback(
    (clientX: number) => {
      const metrics = viewport ? measureTrack(viewport) : null;

      if (!metrics) {
        return null;
      }

      const { inset, rtl, trackBox, viewportBox } = metrics;
      const inView = rtl ? viewportBox.right - clientX : clientX - viewportBox.left;
      const along = rtl ? trackBox.right - clientX : clientX - trackBox.left;
      const position = along / metrics.length;

      return inView < inset || position < 0 || position > 1
        ? null
        : getTimelineTime(range, position);
    },
    [range, viewport],
  );

  React.useImperativeHandle(actionsRef, () => ({ scrollToTime }), [scrollToTime]);

  const context = React.useMemo(
    () => ({ getTimeAt, range, scrollToTime, setViewport, trackLength, viewport }),
    [getTimeAt, range, scrollToTime, trackLength, viewport],
  );

  // A custom property, which React's style type does not list.
  const scaleStyle: (React.CSSProperties & Record<`--${string}`, string>) | undefined =
    trackLength === undefined ? undefined : { "--timeline-track-length": `${trackLength}px` };

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">({ style: scaleStyle }, props),
    render,
  });

  return <TimelineContext value={context}>{element}</TimelineContext>;
};

// Viewport

type TimelineViewportProps = useRender.ComponentProps<"div">;

/** The scrolling element. Name it with `aria-label`, and keep it focusable for arrow keys. */
const TimelineViewport = ({ render, ref, ...props }: TimelineViewportProps) => {
  const { setViewport } = useTimelineContext("<Timeline.Viewport>");

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">({ role: "region", tabIndex: 0 }, props),
    ref: ref ? [setViewport, ref] : setViewport,
    render,
  });
};

// Track

type TimelineTrackProps = useRender.ComponentProps<"div">;

/** `measureTrack` finds the track by its attribute. */
const trackProps = { "data-timeline-track": "", style: { position: "relative" } as const };

/** A lane the width of the range. Spans and marks inside it are placed against it. */
const TimelineTrack = ({ render, ...props }: TimelineTrackProps) =>
  useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(trackProps, props),
    render,
  });

// Span

interface TimelineSpanState extends Record<string, unknown> {
  clippedStart: boolean;
  clippedEnd: boolean;
  /** No `end` was given: the span is still going. */
  open: boolean;
}

type TimelineSpanProps = useRender.ComponentProps<"div", TimelineSpanState> & {
  start: TimelineTime;
  /** Leave out for a span that is still going: it runs to the end of the range. */
  end?: TimelineTime | undefined;
};

/** The flags are written by hand below, with their words hyphenated. */
const spanAttributes = {
  clippedEnd: () => null,
  clippedStart: () => null,
};

const spanStyle = ({ offset, size }: TimelineSpanPosition): React.CSSProperties => ({
  insetInlineStart: percent(offset),
  position: "absolute",
  width: percent(size),
});

/**
 * A stretch of time in a track. Renders nothing when none of it is in the range.
 *
 * State: `data-clipped-start`, `data-clipped-end` and `data-open`.
 */
const TimelineSpan = ({ start, end, render, ...props }: TimelineSpanProps) => {
  const { range } = useTimelineContext("<Timeline.Span>");
  const position = getTimelineSpan(range, start, end);

  const state: TimelineSpanState = {
    clippedEnd: position?.clippedEnd ?? false,
    clippedStart: position?.clippedStart ?? false,
    open: end === undefined,
  };

  const flags = {
    "data-clipped-end": dataFlag(state.clippedEnd),
    "data-clipped-start": dataFlag(state.clippedStart),
  };

  return useRender({
    render,
    state,
    defaultTagName: "div",
    enabled: position !== null,
    props: position
      ? mergeProps<"div">({ ...flags, style: spanStyle(position) }, props)
      : undefined,
    stateAttributesMapping: spanAttributes,
  });
};

// Mark

type TimelineMarkProps = useRender.ComponentProps<"div"> & {
  time: TimelineTime;
};

/**
 * One moment: a point of no width at that place along its positioned parent, for a milestone, a
 * gridline, a tick or the present. Renders nothing outside the range.
 */
const TimelineMark = ({ time, render, ...props }: TimelineMarkProps) => {
  const { range } = useTimelineContext("<Timeline.Mark>");
  const visible = isInTimelineRange(range, time);

  return useRender({
    defaultTagName: "div",
    enabled: visible,
    props: visible
      ? mergeProps<"div">(
          {
            style: {
              insetInlineStart: percent(getTimelinePosition(range, time)),
              position: "absolute",
            },
          },
          props,
        )
      : undefined,
    render,
  });
};

// Ticks

interface TimelineTicksProps {
  /** Calendar boundaries to mark. Without it or `values`, ticks mark even durations. */
  interval?: TimelineInterval | undefined;
  /** Keeps every nth calendar boundary. */
  step?: number | undefined;
  /** The first day of a week, from 0 for Sunday. Defaults to Monday. */
  weekStartsOn?: number | undefined;
  /** The most duration ticks to make. */
  maxCount?: number | undefined;
  /** The ticks themselves, in place of generated ones. */
  values?: readonly number[] | undefined;
  /** Draws one tick, usually as a `Timeline.Mark` at the time. */
  children: (time: number, index: number) => React.ReactNode;
}

/** Calls its child function for each tick in the range. Renders no element of its own. */
const TimelineTicks = ({
  interval,
  step,
  weekStartsOn,
  maxCount,
  values,
  children,
}: TimelineTicksProps) => {
  const { range } = useTimelineContext("<Timeline.Ticks>");

  const ticks = React.useMemo(() => {
    if (values) {
      return values;
    }

    return interval
      ? getCalendarTicks(range, interval, { step, weekStartsOn })
      : getDurationTicks(range, maxCount);
  }, [interval, maxCount, range, step, values, weekStartsOn]);

  return ticks.map((time, index) => (
    <React.Fragment key={time}>{children(time, index)}</React.Fragment>
  ));
};

// Cursor

type TimelineCursorProps = Omit<TimelineMarkProps, "time" | "children"> & {
  /** Draws the cursor's content, such as the date under the pointer. */
  children?: ((time: number) => React.ReactNode) | undefined;
};

/**
 * A `Mark` that follows a mouse or pen over the track, also while the track scrolls under it.
 * Hidden from assistive technology, which reads the spans' own labels.
 */
const TimelineCursor = ({ children, ...props }: TimelineCursorProps) => {
  const { viewport, getTimeAt } = useTimelineContext("<Timeline.Cursor>");
  const [time, setTime] = React.useState<number | null>(null);
  const pointerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    const sync = () => {
      setTime(pointerRef.current === null ? null : getTimeAt(pointerRef.current));
    };

    const move = (event: PointerEvent) => {
      pointerRef.current = event.pointerType === "touch" ? null : event.clientX;
      sync();
    };

    const leave = () => {
      pointerRef.current = null;
      sync();
    };

    viewport?.addEventListener("pointermove", move);
    viewport?.addEventListener("pointerleave", leave);
    // oxlint-disable-next-line github/prefer-observers -- a track moving under a still pointer is only told by scroll.
    viewport?.addEventListener("scroll", sync);

    return () => {
      viewport?.removeEventListener("pointermove", move);
      viewport?.removeEventListener("pointerleave", leave);
      viewport?.removeEventListener("scroll", sync);
    };
  }, [getTimeAt, viewport]);

  return time === null ? null : (
    <TimelineMark aria-hidden {...props} time={time}>
      {children?.(time)}
    </TimelineMark>
  );
};

export {
  TimelineCursor,
  TimelineMark,
  TimelineRoot,
  TimelineSpan,
  TimelineTicks,
  TimelineTrack,
  TimelineViewport,
  useTimeline,
};

export type {
  TimelineActions,
  TimelineAlign,
  TimelineContextValue,
  TimelineCursorProps,
  TimelineMarkProps,
  TimelineRootProps,
  TimelineScrollOptions,
  TimelineSpanProps,
  TimelineSpanState,
  TimelineTicksProps,
  TimelineTrackProps,
  TimelineViewportProps,
};
