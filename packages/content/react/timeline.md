---
title: "Timeline"
description: "Headless time axis: scale, scrolling, spans, ticks and a pointer cursor."
---

A time axis with rows of your own. Everything is placed as a fraction of the range, so spans render on a server and a zoom only changes the track's width.

Use [styled Timeline](/docs/components/timeline) for Erbium's axis, rows and bars.

**Import:** `@erbium-ui/react/timeline`, and `@erbium-ui/react/timeline/core` for the math alone.

## Anatomy

```tsx
import { Timeline, TIMELINE_DAY } from "@erbium-ui/react/timeline";

<Timeline.Root start={start} end={end} unit={TIMELINE_DAY} unitSize={8}>
  <Timeline.Viewport aria-label="Roadmap">
    <Timeline.Track>
      <Timeline.Ticks interval="month">
        {(time) => <Timeline.Mark time={time}>{format(time)}</Timeline.Mark>}
      </Timeline.Ticks>
    </Timeline.Track>
    <Timeline.Track>
      <Timeline.Span start={from} end={to} />
      <Timeline.Mark time={milestone} />
      <Timeline.Cursor>{(time) => format(time)}</Timeline.Cursor>
    </Timeline.Track>
  </Timeline.Viewport>
</Timeline.Root>;
```

## Layout

The parts set positions only. Style the viewport to scroll, and give the tracks a width of `var(--timeline-track-length, 100%)`, which the root sets when it has a `unitSize`. Give tracks and marks their heights.

Content before the first track, such as a sticky column of row names, is measured and left out of scrolling and pointer math. Position insets use `inset-inline-start`, so time runs right to left in a right-to-left document.

## API

### `Timeline.Root`

| Prop           | Type                                     | Description                                                      |
| -------------- | ---------------------------------------- | ---------------------------------------------------------------- |
| `start`, `end` | `Date \| number`                         | The range drawn. `end` must be later.                            |
| `unitSize`     | `number`                                 | Pixels for each `unit`. Without it the track fits the viewport.  |
| `unit`         | `number`                                 | Milliseconds that `unitSize` is measured in. A day by default.   |
| `initialTime`  | `Date \| number`                         | The time scrolled into view on mount.                            |
| `initialAlign` | `"start" \| "center" \| "end" \| number` | Where it lands. `"center"` by default.                           |
| `actionsRef`   | `Ref<TimelineActions>`                   | `scrollToTime(time, { align, behavior })` from outside the root. |

A change of range or scale keeps the time at the middle of the view in place, so you can zoom or load earlier history.

### Parts

- `Timeline.Viewport`: the scrolling region. Name it with `aria-label`.
- `Timeline.Track`: a lane the width of the range.
- `Timeline.Span`: from `start` to `end`, or to the end of the range while still going. Renders nothing outside the range. Data attributes: `data-clipped-start`, `data-clipped-end`, `data-open`.
- `Timeline.Mark`: a point at `time`, for milestones, gridlines, ticks and the present.
- `Timeline.Ticks`: calls its child for each calendar boundary of `interval` (`hour`, `day`, `week`, `month`, `quarter`, `year`), with `step` and `weekStartsOn`. Without an `interval` it marks even durations, up to `maxCount`. `values` supplies your own.
- `Timeline.Cursor`: a mark under a mouse or pen, calling its child with the time.

`useTimeline()` returns `range`, `trackLength`, `viewport`, `scrollToTime` and `getTimeAt(clientX)`, which is what a drag needs to turn a pointer into a time.

### Core

| Function                                   | Returns                                                  |
| ------------------------------------------ | -------------------------------------------------------- |
| `getTimelineRange(start, end)`             | A checked range.                                         |
| `getTimelinePosition(range, time)`         | The time as a fraction of the range.                     |
| `getTimelineTime(range, position)`         | The time at a fraction.                                  |
| `getTimelineSpan(range, start, end?)`      | The visible `offset` and `size`, or `null`.              |
| `getCalendarTicks(range, interval, opts?)` | Local calendar boundaries.                               |
| `getDurationTicks(range, maxCount?)`       | Steps of 1, 2 or 5 times a power of ten.                 |
| `foldTimelineItems(items, isMinor, opts?)` | Items, with runs of `minRun` or more minor ones grouped. |

`TIMELINE_SECOND`, `TIMELINE_MINUTE`, `TIMELINE_HOUR` and `TIMELINE_DAY` are milliseconds.
