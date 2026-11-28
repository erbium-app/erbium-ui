---
title: "Timeline"
description: "Rows on a time axis, for roadmaps, subscriptions and traces."
---

## Usage

Import from `@erbium/ui/components/timeline`. `Timeline` takes the range it draws. Each row holds a track, and spans, milestones and captions are placed in it by time.

```tsx
<Timeline start={january} end={july} unitSize={8} initialTime={today}>
  <TimelineViewport aria-label="Roadmap" className="max-h-96">
    <TimelineHeader>
      <TimelineCorner>Project</TimelineCorner>
      <TimelineAxis>
        <TimelineTicks interval="month" locale="en-US" />
        <TimelineTicks interval="week" locale="en-US" centered />
        <TimelinePin time={today}>Today</TimelinePin>
      </TimelineAxis>
    </TimelineHeader>
    <TimelineBody>
      <TimelineGrid interval="month" />
      <TimelineRow>
        <TimelineRowHeader>Search</TimelineRowHeader>
        <TimelineTrack>
          <TimelineSpan start={february} end={may} />
          <TimelineMilestone time={april} />
        </TimelineTrack>
      </TimelineRow>
      <TimelineLine time={today} />
    </TimelineBody>
  </TimelineViewport>
</Timeline>
```

Built on the unstyled [Timeline primitive](/docs/react/timeline), which explains the scale, scrolling and tick math. For a list of events in order, use [Activity Feed](/docs/components/activity-feed).

## Scale

- **`unitSize`** sets the pixels for each `unit` of time, a day by default, and the viewport scrolls.
- **Without it** the whole range fits the width.
- **`initialTime`** is scrolled into view on mount, at `initialAlign`.

## Rows

| `size`    | Use                                                 |
| --------- | --------------------------------------------------- |
| `default` | Dense rows with slim bars: histories and traces.    |
| `tall`    | A name inside each bar.                             |
| `stacked` | A title above the bar and milestone names below it. |

Set `size` on `Timeline`, or on one `TimelineRow` to differ from the rest. `variant="group"` makes a row a heading, and `data-selected` marks the chosen one.

## Spans

| `variant`   | Reads as                          |
| ----------- | --------------------------------- |
| `solid`     | Time that happened or is planned. |
| `faded`     | Not yet begun.                    |
| `striped`   | Provisional, such as a trial.     |
| `barred`    | Held, such as a pause.            |
| `projected` | A forecast past the end of a bar. |
| `frame`     | The line around a run of spans.   |

`tone` is `neutral`, `info`, `success`, `warning` or `error`. A pattern or a tone is never the only signal: name each span with its state and dates, in `aria-label` or hidden text.

## Surface

The pinned header and row column are painted with `--timeline-surface`, the page background by default. On a panel, set `[--timeline-surface:var(--surface-panel)]`. `--timeline-label-width` sets the column's width.

## Parts

- `Timeline`, `TimelineViewport`: the range and scale, and the scrolling area.
- `TimelineHeader`, `TimelineCorner`, `TimelineAxis`, `TimelineTicks`: the pinned axis. Stack one `TimelineTicks` per tier.
- `TimelineBody`, `TimelineRow`, `TimelineRowHeader`, `TimelineTrack`: the rows, as a list.
- `TimelineSpan`, `TimelineDivider`, `TimelineProgress`, `TimelineSpanLabel`: bars and their content.
- `TimelineMilestone`, `TimelineDiamond`, `TimelineCaption`: moments and free text.
- `TimelineGrid`, `TimelineLine`, `TimelinePin`, `TimelineCursor`, `TimelineCursorPin`: rules and their labels.

## Time zones

Calendar ticks and formatted dates use the local time zone and, without `locale`, the runtime's language. A server in another zone renders them differently, so render a calendar timeline on the client or agree on both.

## Not included

Dragging and resizing bars, dependency lines, pinch zoom and row virtualization are not part of the timeline.
