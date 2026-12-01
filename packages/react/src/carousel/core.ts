type CarouselOrientation = "horizontal" | "vertical";

type CarouselAlign = "start" | "center" | "end";

type CarouselDirection = "ltr" | "rtl";

/** What moved the carousel to a new position. */
type CarouselChangeReason =
  | "autoplay"
  | "button"
  | "drag"
  | "focus"
  | "imperative"
  | "indicator"
  | "keyboard";

/** What started or stopped autoplay. */
type CarouselAutoplayChangeReason =
  /** The autoplay button. */
  | "toggle"
  /** Someone moved the carousel, or autoplay reached the end of a carousel that does not loop. */
  | "navigation"
  /** `actions.play()` or `actions.pause()`. */
  | "imperative";

/** A move a key asks for. */
type CarouselKeyAction = "next" | "previous" | "first" | "last";

interface CarouselLayout {
  orientation: CarouselOrientation;
  direction: CarouselDirection;
}

interface CarouselPosition {
  /** Zero-based index of the selected position. */
  value: number;
  /** Number of positions. */
  count: number;
  /** The engine can move back from `value`. False at the start of a carousel that does not loop. */
  canPrevious: boolean;
  /** The engine can move on from `value`. False at the end of a carousel that does not loop. */
  canNext: boolean;
}

type KeyboardInput = Pick<
  KeyboardEvent,
  "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey"
>;

/** Autoplay progress after a frame. */
interface AutoplayStep {
  /** Progress on the current slide, from 0 to 1. */
  progress: number;
  /** The slide's time is up. */
  done: boolean;
}

/** A frame longer than this is a stall, such as a background tab, not playback. */
const AUTOPLAY_MAX_FRAME_MS = 100;

const userReasons: ReadonlySet<CarouselChangeReason> = new Set([
  "button",
  "drag",
  "focus",
  "indicator",
  "keyboard",
]);

/** Whether a person caused the move, rather than code or autoplay. User moves stop autoplay. */
const isUserReason = (reason: CarouselChangeReason) => userReasons.has(reason);

/**
 * The move a key asks for. Arrows follow the reading direction across and run top to bottom
 * down. Any modifier leaves the key alone, so chords such as Alt+ArrowLeft (Back) stay the
 * browser's.
 */
const getCarouselKeyAction = (
  event: KeyboardInput,
  { orientation, direction }: CarouselLayout
): CarouselKeyAction | null => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return null;
  }

  const forward = direction === "rtl" ? "ArrowLeft" : "ArrowRight";
  const backward = direction === "rtl" ? "ArrowRight" : "ArrowLeft";
  const nextKey = orientation === "horizontal" ? forward : "ArrowDown";
  const previousKey = orientation === "horizontal" ? backward : "ArrowUp";

  const actions = new Map<string, CarouselKeyAction>([
    [nextKey, "next"],
    [previousKey, "previous"],
    ["Home", "first"],
    ["End", "last"],
  ]);

  return actions.get(event.key) ?? null;
};

/** The position a move goes to, or null when it goes nowhere. Next and previous wrap only when the engine can. */
const getCarouselTarget = (
  action: CarouselKeyAction,
  { value, count, canPrevious, canNext }: CarouselPosition
): number | null => {
  if (count < 1) {
    return null;
  }

  const targets: Record<CarouselKeyAction, number | null> = {
    first: 0,
    last: count - 1,
    next: canNext ? (value + 1) % count : null,
    previous: canPrevious ? (value - 1 + count) % count : null,
  };

  const target = targets[action];

  return target === value ? null : target;
};

/** Where autoplay goes after `value`, or null at the end of a carousel that does not loop. */
const getAutoplayTarget = (position: CarouselPosition) =>
  getCarouselTarget("next", position);

/** Keeps a value inside the positions there are. Without positions yet, the value stands. */
const clampCarouselValue = (value: number, count: number) =>
  count < 1 ? value : Math.min(Math.max(Math.trunc(value), 0), count - 1);

/**
 * Adds a frame's time to autoplay progress, from 0 to 1 over `durationMs`. A stalled frame adds
 * nothing. `done` is true once the slide's time is up.
 */
const advanceAutoplayProgress = (
  progress: number,
  elapsedMs: number,
  durationMs: number
): AutoplayStep => {
  if (elapsedMs >= AUTOPLAY_MAX_FRAME_MS || elapsedMs < 0) {
    return { done: progress >= 1, progress };
  }

  const next = durationMs > 0 ? progress + elapsedMs / durationMs : 1;

  return next >= 1
    ? { done: true, progress: 1 }
    : { done: false, progress: next };
};

/** The default accessible name of a slide: "1 of 5". */
const getDefaultSlideLabel = (index: number, count: number) =>
  `${index + 1} of ${count}`;

/** The default status announced after a move: "Slide 2 of 5". */
const getDefaultAnnouncement = (value: number, count: number) =>
  `Slide ${value + 1} of ${count}`;

export {
  advanceAutoplayProgress,
  AUTOPLAY_MAX_FRAME_MS,
  clampCarouselValue,
  getAutoplayTarget,
  getCarouselKeyAction,
  getCarouselTarget,
  getDefaultAnnouncement,
  getDefaultSlideLabel,
  isUserReason,
};

export type {
  AutoplayStep,
  CarouselAlign,
  CarouselAutoplayChangeReason,
  CarouselChangeReason,
  CarouselDirection,
  CarouselKeyAction,
  CarouselLayout,
  CarouselOrientation,
  CarouselPosition,
};
