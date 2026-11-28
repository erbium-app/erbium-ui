// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";
import {
  foldTimelineItems,
  getCalendarTicks,
  getDurationTicks,
  getTimelineRange,
  getTimelineSpan,
  TIMELINE_HOUR,
} from "./core";

const range = getTimelineRange(0, 100);

const day = (month: number, date: number) => new Date(2026, month, date).getTime();

const days = (ticks: number[]) =>
  ticks.map((tick) => {
    const date = new Date(tick);

    return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}`;
  });

describe("timeline core", () => {
  it("refuses a range that does not move forward", () => {
    expect(() => getTimelineRange(5, 5)).toThrow(RangeError);
    expect(() => getTimelineRange(0, Number.NaN)).toThrow(RangeError);
  });

  it("cuts a span to the range and says which ends were cut", () => {
    expect([
      getTimelineSpan(range, -50, 25),
      getTimelineSpan(range, 75),
      getTimelineSpan(range, 100, 120),
    ]).toStrictEqual([
      { clippedEnd: false, clippedStart: true, offset: 0, size: 0.25 },
      { clippedEnd: false, clippedStart: false, offset: 0.75, size: 0.25 },
      null,
    ]);
  });

  it("keeps a span of no length while its moment is in view", () => {
    expect([
      getTimelineSpan(range, 100, 100)?.size,
      getTimelineSpan(range, 101, 101),
    ]).toStrictEqual([0, null]);
  });

  it("marks local calendar boundaries, weeks from Monday", () => {
    const march = getTimelineRange(day(1, 25), day(2, 20));

    expect({
      months: days(getCalendarTicks(march, "month")),
      weeks: days(getCalendarTicks(march, "week")),
    }).toStrictEqual({
      months: ["3/1 0"],
      weeks: ["3/2 0", "3/9 0", "3/16 0"],
    });
  });

  it("keeps the same ticks when a stepped range moves", () => {
    const first = getCalendarTicks(getTimelineRange(day(0, 1), day(11, 31)), "month", { step: 3 });
    const later = getCalendarTicks(getTimelineRange(day(1, 15), day(11, 31)), "month", { step: 3 });

    expect(later).toStrictEqual(first.slice(1));
  });

  it("steps hours by elapsed time", () => {
    const start = day(4, 1);

    expect(
      getCalendarTicks(getTimelineRange(start, start + 7 * TIMELINE_HOUR), "hour", { step: 3 }),
    ).toStrictEqual([start, start + 3 * TIMELINE_HOUR, start + 6 * TIMELINE_HOUR]);
  });

  it("picks a round duration step and counts from the start", () => {
    expect([
      getDurationTicks(getTimelineRange(0, 4200)),
      getDurationTicks(getTimelineRange(1000, 1000.3), 4),
    ]).toStrictEqual([
      [0, 1000, 2000, 3000, 4000],
      [1000, 1000.1, 1000.2, 1000.3],
    ]);
  });

  it("folds runs of minor items and leaves short runs alone", () => {
    const segments = foldTimelineItems([1, 0, 2, 0, 0, 3], (item) => item === 0);

    expect(segments).toStrictEqual([
      { item: 1, type: "item" },
      { item: 0, type: "item" },
      { item: 2, type: "item" },
      { items: [0, 0], type: "fold" },
      { item: 3, type: "item" },
    ]);
  });
});
