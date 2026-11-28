/*
 * The timeline's math, with no React: where a time sits in a range, which calendar or duration
 * ticks fall in it, and which runs of minor entries fold away. Positions are fractions of the
 * range, so they do not depend on the track's width and a zoom moves nothing but the track.
 */

/** A moment as a `Date` or as milliseconds. Durations may use any origin, such as 0. */
type TimelineTime = Date | number;

/** The stretch of time a timeline draws, in milliseconds. */
interface TimelineRange {
  start: number;
  end: number;
}

/** A stretch of time placed on a range, as fractions of the range. */
interface TimelineSpanPosition {
  /** Where the visible part starts, from 0 at the start of the range. */
  offset: number;
  /** How much of the range the visible part covers. */
  size: number;
  /** The span starts before the range. */
  clippedStart: boolean;
  /** The span ends after the range. */
  clippedEnd: boolean;
}

type TimelineInterval = "hour" | "day" | "week" | "month" | "quarter" | "year";

interface CalendarTickOptions {
  /** Keeps every nth boundary, counted from a fixed origin so ticks do not shift. */
  step?: number | undefined;
  /** The first day of a week, from 0 for Sunday. Defaults to Monday. */
  weekStartsOn?: number | undefined;
}

type TimelineFoldSegment<Item> =
  | { type: "item"; item: Item }
  | { type: "fold"; items: readonly Item[] };

const TIMELINE_SECOND = 1000;

const TIMELINE_MINUTE = 60 * TIMELINE_SECOND;

const TIMELINE_HOUR = 60 * TIMELINE_MINUTE;

const TIMELINE_DAY = 24 * TIMELINE_HOUR;

/** Stops a tiny interval over a huge range from locking the page. */
const MAX_TICKS = 2000;

const toTimelineTime = (time: TimelineTime): number =>
  time instanceof Date ? time.getTime() : time;

const getTimelineRange = (start: TimelineTime, end: TimelineTime): TimelineRange => {
  const from = toTimelineTime(start);
  const to = toTimelineTime(end);

  if (!(Number.isFinite(from) && Number.isFinite(to) && to > from)) {
    throw new RangeError("A timeline needs a finite end that is later than its start.");
  }

  return { end: to, start: from };
};

/** The fraction of the range at a time. Below 0 or above 1 when the time is outside it. */
const getTimelinePosition = (range: TimelineRange, time: TimelineTime): number =>
  (toTimelineTime(time) - range.start) / (range.end - range.start);

/** The time at a fraction of the range. */
const getTimelineTime = (range: TimelineRange, position: number): number =>
  range.start + position * (range.end - range.start);

const isInTimelineRange = (range: TimelineRange, time: TimelineTime): boolean => {
  const value = toTimelineTime(time);

  return value >= range.start && value <= range.end;
};

/**
 * Places a span on the range, cut to its visible part. Leave `end` out for a span that is still
 * going. `null` when none of it is visible.
 */
const getTimelineSpan = (
  range: TimelineRange,
  start: TimelineTime,
  end?: TimelineTime,
): TimelineSpanPosition | null => {
  const from = toTimelineTime(start);
  const to = end === undefined ? range.end : Math.max(from, toTimelineTime(end));

  // A span of no length still shows when its one moment is inside the range.
  const outside =
    from === to ? !isInTimelineRange(range, from) : to <= range.start || from >= range.end;

  if (outside) {
    return null;
  }

  const offset = getTimelinePosition(range, Math.max(from, range.start));

  const size = getTimelinePosition(range, Math.min(to, range.end)) - offset;

  return {
    offset,
    size,
    clippedEnd: to > range.end,
    clippedStart: from < range.start,
  };
};

interface IntervalRule {
  /** The boundary at or before a date. */
  floor: (date: Date, step: number, weekStartsOn: number) => Date;
  /** The boundary `step` intervals later. */
  next: (date: Date, step: number) => Date;
}

/** Local midnight. `setFullYear` keeps years below 100, which the constructor would shift. */
const localDate = (year: number, month: number, day: number) => {
  const date = new Date(2000, 0, 1);

  date.setFullYear(year, month, day);

  return date;
};

const modulo = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

/** Whole local days since 1970, unaffected by clock changes. */
const dayNumber = (date: Date) =>
  Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / TIMELINE_DAY);

const addDays = (date: Date, days: number) =>
  localDate(date.getFullYear(), date.getMonth(), date.getDate() + days);

const monthRule = (months: number): IntervalRule => ({
  floor: (date, step) => {
    const index = date.getFullYear() * 12 + date.getMonth();
    const floored = index - modulo(index, months * step);

    return localDate(Math.floor(floored / 12), modulo(floored, 12), 1);
  },
  next: (date, step) => localDate(date.getFullYear(), date.getMonth() + months * step, 1),
});

const intervalRules: Record<TimelineInterval, IntervalRule> = {
  day: {
    floor: (date, step) => addDays(date, -modulo(dayNumber(date), step)),
    next: addDays,
  },
  hour: {
    floor: (date, step) => {
      const floored = new Date(date);

      floored.setHours(date.getHours() - modulo(date.getHours(), step), 0, 0, 0);

      return floored;
    },
    // Added as time, so an hour the clocks skip or repeat cannot stall the walk.
    next: (date, step) => new Date(date.getTime() + step * TIMELINE_HOUR),
  },
  month: monthRule(1),
  quarter: monthRule(3),
  week: {
    floor: (date, step, weekStartsOn) => {
      const start = addDays(date, -modulo(date.getDay() - weekStartsOn, 7));
      const week = Math.floor(dayNumber(start) / 7);

      return addDays(start, -7 * modulo(week, step));
    },
    next: (date, step) => addDays(date, 7 * step),
  },
  year: monthRule(12),
};

/** The calendar boundaries of an interval inside the range, in the local time zone. */
const getCalendarTicks = (
  range: TimelineRange,
  interval: TimelineInterval,
  { step = 1, weekStartsOn = 1 }: CalendarTickOptions = {},
): number[] => {
  const rule = intervalRules[interval];
  const every = Math.max(1, Math.trunc(step));
  const ticks: number[] = [];
  let date = rule.floor(new Date(range.start), every, weekStartsOn);

  while (date.getTime() < range.end && ticks.length < MAX_TICKS) {
    if (date.getTime() >= range.start) {
      ticks.push(date.getTime());
    }

    date = rule.next(date, every);
  }

  return ticks;
};

/**
 * Evenly spaced ticks for a duration, counted from the start of the range, at a step of 1, 2 or 5
 * times a power of ten. For traces and recordings, where the calendar means nothing.
 */
const getDurationTicks = (range: TimelineRange, maxCount = 6): number[] => {
  const duration = range.end - range.start;
  const rough = duration / Math.max(1, maxCount - 1);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = magnitude * ([1, 2, 5].find((factor) => factor * magnitude >= rough) ?? 10);
  // The tolerance keeps the last tick when the division lands just under a whole number.
  const count = Math.floor(duration / step + 1e-9) + 1;

  return Array.from({ length: count }, (_, index) => range.start + index * step);
};

/**
 * Groups neighbouring minor entries so a list can fold them behind one row. A run shorter than
 * `minRun` stays as it is.
 */
const foldTimelineItems = <Item>(
  items: readonly Item[],
  isMinor: (item: Item) => boolean,
  { minRun = 2 }: { minRun?: number | undefined } = {},
): TimelineFoldSegment<Item>[] => {
  const segments: TimelineFoldSegment<Item>[] = [];
  let run: Item[] = [];

  const flush = () => {
    if (run.length >= Math.max(1, minRun)) {
      segments.push({ items: run, type: "fold" });
    } else {
      segments.push(...run.map((item) => ({ item, type: "item" as const })));
    }

    run = [];
  };

  for (const item of items) {
    if (isMinor(item)) {
      run.push(item);
    } else {
      flush();
      segments.push({ item, type: "item" });
    }
  }

  flush();

  return segments;
};

export {
  foldTimelineItems,
  getCalendarTicks,
  getDurationTicks,
  getTimelinePosition,
  getTimelineRange,
  getTimelineSpan,
  getTimelineTime,
  isInTimelineRange,
  TIMELINE_DAY,
  TIMELINE_HOUR,
  TIMELINE_MINUTE,
  TIMELINE_SECOND,
  toTimelineTime,
};

export type {
  CalendarTickOptions,
  TimelineFoldSegment,
  TimelineInterval,
  TimelineRange,
  TimelineSpanPosition,
  TimelineTime,
};
