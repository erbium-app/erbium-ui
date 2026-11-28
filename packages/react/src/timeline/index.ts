import {
  TimelineCursor,
  TimelineMark,
  TimelineRoot,
  TimelineSpan,
  TimelineTicks,
  TimelineTrack,
  TimelineViewport,
} from "./parts";

/**
 * A time axis: `Root` holds the range and scale, `Viewport` scrolls it, each `Track` is a lane
 * with `Span`s for stretches of time and `Mark`s for moments, `Ticks` walks the calendar or a
 * duration, and `Cursor` follows the pointer.
 */
const Timeline = {
  Cursor: TimelineCursor,
  Mark: TimelineMark,
  Root: TimelineRoot,
  Span: TimelineSpan,
  Ticks: TimelineTicks,
  Track: TimelineTrack,
  Viewport: TimelineViewport,
};

export { Timeline };

export { useTimeline } from "./parts";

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
} from "./parts";

export * from "./core";
