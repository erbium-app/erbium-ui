/*
 * The scroller's rules, free of the DOM: where the view stands, what a reader's input means, and
 * which mode follows. `controller.ts` measures the page and applies them.
 */

/**
 * What the view does as content changes.
 *
 * - `following`: keeps to the end as content grows.
 * - `anchored`: holds a new turn near the top while its reply grows into the room below it.
 * - `reading`: stays where the reader is; content above it changing moves nothing on screen.
 * - `restoring`: holds a restored position while the content settles.
 */
type MessageScrollerMode = "following" | "anchored" | "reading" | "restoring";

/** Where a transcript opens before the reader scrolls it. */
type MessageScrollerDefaultScrollPosition = "start" | "end" | "last-anchor";

/** Which edge of a row a jump lines up with the view. */
type MessageScrollerScrollAlign = "start" | "center" | "end";

interface MessageScrollerScrollOptions {
  /** `smooth` animates; reduced motion always jumps. @default "auto" */
  behavior?: ScrollBehavior;
}

interface MessageScrollerScrollToMessageOptions extends MessageScrollerScrollOptions {
  /** @default "start" */
  align?: MessageScrollerScrollAlign;
  /** Space between the row and the edge it lines up with, in pixels. Defaults to `scrollMargin`. */
  scrollMargin?: number;
}

/** What the reader can still scroll to, and what the view is doing. */
interface MessageScrollerScrollable {
  /** Content is above the view. */
  start: boolean;
  /** Content is below the view, further than `scrollEndThreshold`. */
  end: boolean;
  /** The view keeps to the end as content grows. */
  following: boolean;
  /** A new turn is held near the top while its reply streams below it. */
  anchored: boolean;
}

/** Which rows are on screen, and the turn the reader is in. */
interface MessageScrollerVisibility {
  /** The last anchor row at or above the reading line, or `null` above the first one. */
  currentAnchorId: string | null;
  /** The ids of the rows that intersect the view, in order. */
  visibleMessageIds: readonly string[];
}

/** The scroll numbers of a viewport, as the DOM reports them. */
interface ScrollMetrics {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}

/** Content below the view counts as the end within this many pixels, the default rejoin zone. */
const DEFAULT_SCROLL_END_THRESHOLD = 80;

/** Room kept above a newly anchored turn, so the end of the previous one shows. */
const DEFAULT_SCROLL_PREVIOUS_ITEM_PEEK = 64;

/**
 * How far short of the end still reaches it. Chrome rounds `scrollHeight` and `clientHeight` to
 * whole pixels but scrolls in zoomed ones, so under page zoom the furthest position can sit up to
 * 4px short; Firefox scrolls in fractions.
 */
const END_SLACK = 4;

/** Moves smaller than this are rounding, not movement. */
const POSITION_EPSILON = 0.5;

/**
 * How long after a gesture (wheel, touch, key, scrollbar press, focus) a scroll still counts as
 * the reader's. Each scroll inside the window extends it, so a fling's momentum, which sends
 * scroll events with no input behind them, stays the reader's to its end.
 */
const GESTURE_WINDOW_MS = 300;

/**
 * How long after content changes an unexplained upward scroll is taken for the browser clamping
 * the position (Safari does while it swaps nodes) rather than the reader leaving. With nothing
 * changed, such a move came from find-in-page or assistive technology, and it is the reader's.
 */
const LAYOUT_WINDOW_MS = 150;

/** How long a smooth jump may take before it counts as landed, for browsers without `scrollend`. */
const SMOOTH_SCROLL_TIMEOUT_MS = 1000;

const EMPTY_SCROLLABLE: MessageScrollerScrollable = Object.freeze({
  anchored: false,
  end: false,
  following: false,
  start: false,
});

const EMPTY_VISIBILITY: MessageScrollerVisibility = Object.freeze({
  currentAnchorId: null,
  visibleMessageIds: Object.freeze([]),
});

/** The furthest the view can scroll. A position past either end is iOS's rubber band. */
const maxScrollTop = ({ scrollHeight, clientHeight }: ScrollMetrics) =>
  Math.max(0, scrollHeight - clientHeight);

/** The position clamped to the scroll range, so a rubber band never reads as movement. */
const clampScrollTop = (metrics: ScrollMetrics) =>
  Math.min(Math.max(metrics.scrollTop, 0), maxScrollTop(metrics));

/**
 * How far the view is above the end of the content. Room reserved below an anchored turn is
 * layout, not content, so it does not count.
 */
const distanceFromEnd = (metrics: ScrollMetrics, reservedRoom: number) =>
  Math.max(0, maxScrollTop(metrics) - reservedRoom - clampScrollTop(metrics));

/** The scroll position that shows the end of the content, reserved room excluded. */
const endScrollTop = (metrics: ScrollMetrics, reservedRoom: number) =>
  Math.max(0, maxScrollTop(metrics) - reservedRoom);

/**
 * The room to reserve below the content so that `target` can be scrolled to: none when the
 * content already reaches that far.
 */
const roomFor = (
  target: number,
  {
    clientHeight,
    contentHeight,
  }: { clientHeight: number; contentHeight: number }
) => Math.max(0, Math.ceil(target + clientHeight - contentHeight));

/** Keys that scroll the view toward the start. */
const UPWARD_KEYS = new Set(["ArrowUp", "PageUp", "Home"]);

/** Keys that scroll the view at all. */
const SCROLL_KEYS = new Set([
  "ArrowDown",
  "ArrowUp",
  "End",
  "Home",
  "PageDown",
  "PageUp",
  " ",
]);

/** Whether a key press scrolls the view, and which way. `null` for any other key. */
const keyDirection = (key: string, shiftKey: boolean) => {
  if (!SCROLL_KEYS.has(key)) {
    return null;
  }

  if (UPWARD_KEYS.has(key) || (key === " " && shiftKey)) {
    return "up";
  }

  return "down";
};

/** The scroll position that lines a row up with the view. */
const alignedScrollTop = ({
  align,
  rowTop,
  rowHeight,
  clientHeight,
  scrollMargin,
}: {
  /** The row's top in content coordinates: its offset from the top of the scrolled content. */
  rowTop: number;
  rowHeight: number;
  clientHeight: number;
  align: MessageScrollerScrollAlign;
  scrollMargin: number;
}) => {
  if (align === "end") {
    return rowTop + rowHeight - clientHeight + scrollMargin;
  }

  if (align === "center") {
    return rowTop + rowHeight / 2 - clientHeight / 2;
  }

  return rowTop - scrollMargin;
};

/** Two snapshots with the same values, so an unchanged state notifies nobody. */
const sameScrollable = (
  a: MessageScrollerScrollable,
  b: MessageScrollerScrollable
) =>
  a.start === b.start &&
  a.end === b.end &&
  a.following === b.following &&
  a.anchored === b.anchored;

const sameVisibility = (
  a: MessageScrollerVisibility,
  b: MessageScrollerVisibility
) =>
  a.currentAnchorId === b.currentAnchorId &&
  a.visibleMessageIds.length === b.visibleMessageIds.length &&
  a.visibleMessageIds.every((id, index) => id === b.visibleMessageIds[index]);

export {
  DEFAULT_SCROLL_END_THRESHOLD,
  DEFAULT_SCROLL_PREVIOUS_ITEM_PEEK,
  EMPTY_SCROLLABLE,
  EMPTY_VISIBILITY,
  END_SLACK,
  GESTURE_WINDOW_MS,
  LAYOUT_WINDOW_MS,
  POSITION_EPSILON,
  SMOOTH_SCROLL_TIMEOUT_MS,
  alignedScrollTop,
  clampScrollTop,
  distanceFromEnd,
  endScrollTop,
  keyDirection,
  maxScrollTop,
  roomFor,
  sameScrollable,
  sameVisibility,
};

export type {
  MessageScrollerDefaultScrollPosition,
  MessageScrollerMode,
  MessageScrollerScrollAlign,
  MessageScrollerScrollOptions,
  MessageScrollerScrollToMessageOptions,
  MessageScrollerScrollable,
  MessageScrollerVisibility,
  ScrollMetrics,
};
