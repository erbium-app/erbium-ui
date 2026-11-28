import { useState } from "react";
import type * as React from "react";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { SegmentedControl, SegmentedControlItem } from "@erbium/ui/components/segmented-control";
import {
  Timeline,
  TimelineAxis,
  TimelineBody,
  TimelineCaption,
  TimelineCorner,
  TimelineCursor,
  TimelineCursorPin,
  TimelineDivider,
  TimelineGrid,
  TimelineHeader,
  TimelineLine,
  TimelinePin,
  TimelineRow,
  TimelineRowHeader,
  TimelineSpan,
  TimelineTicks,
  TimelineTrack,
  TimelineViewport,
} from "@erbium/ui/components/timeline";
import type { TimelineTone } from "@erbium/ui/components/timeline";

const day = (month: number, date: number) => new Date(2026, month - 1, date).getTime();

const today = day(5, 18);
const dates = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short" });

type Kind = "trial" | "billed" | "pastDue" | "paused" | "upcoming";

type SpanVariant = NonNullable<React.ComponentProps<typeof TimelineSpan>["variant"]>;

const kinds: Record<Kind, { name: string; variant: SpanVariant }> = {
  billed: { name: "Billed", variant: "solid" },
  pastDue: { name: "Past due", variant: "solid" },
  paused: { name: "Paused", variant: "barred" },
  trial: { name: "Trial", variant: "striped" },
  upcoming: { name: "Upcoming", variant: "faded" },
};

interface Run {
  /** Where a billing cycle gives way to the next. */
  cycles?: number[];
  end: number;
  kind: Kind;
  start: number;
  tone?: TimelineTone;
}

interface Subscription {
  customer: string;
  note?: string;
  plan: string;
  runs: Run[];
  /** The line around the whole bar. */
  tone?: TimelineTone;
}

const subscriptions: Subscription[] = [
  {
    customer: "Northwind",
    plan: "Pro",
    runs: [
      { end: day(2, 24), kind: "trial", start: day(2, 10) },
      { cycles: [day(3, 24), day(4, 24)], end: day(5, 24), kind: "billed", start: day(2, 24) },
      { cycles: [day(6, 24)], end: day(7, 24), kind: "upcoming", start: day(5, 24) },
    ],
  },
  {
    customer: "Contoso",
    note: "Ends Jun 2",
    plan: "Team",
    runs: [
      {
        cycles: [day(4, 2), day(5, 2)],
        end: day(6, 2),
        kind: "billed",
        start: day(3, 2),
        tone: "warning",
      },
    ],
    tone: "warning",
  },
  {
    customer: "Fabrikam",
    note: "Resumes Jul 1",
    plan: "Hobby",
    runs: [
      { cycles: [day(3, 1)], end: day(4, 1), kind: "billed", start: day(2, 1) },
      { end: day(7, 1), kind: "paused", start: day(4, 1) },
    ],
  },
  {
    customer: "Tailspin",
    note: "Payment failed",
    plan: "Pro",
    runs: [
      { end: day(4, 12), kind: "billed", start: day(3, 12) },
      { end: day(5, 12), kind: "pastDue", start: day(4, 12), tone: "error" },
    ],
  },
  {
    customer: "Litware",
    plan: "Team",
    runs: [
      { end: day(5, 25), kind: "trial", start: day(5, 11) },
      { cycles: [day(6, 25)], end: day(7, 25), kind: "upcoming", start: day(5, 25) },
    ],
  },
  {
    customer: "Proseware",
    plan: "Hobby",
    runs: [
      {
        cycles: [day(2, 20), day(3, 20), day(4, 20)],
        end: day(5, 20),
        kind: "billed",
        start: day(1, 20),
      },
      { cycles: [day(6, 20)], end: day(7, 20), kind: "upcoming", start: day(5, 20) },
    ],
  },
  {
    customer: "Wingtip",
    note: "Ended May 8",
    plan: "Pro",
    runs: [{ cycles: [day(4, 8)], end: day(5, 8), kind: "billed", start: day(3, 8) }],
  },
];

const zooms = [
  { id: "month", label: "Month", tick: 1, unitSize: 12 },
  { id: "quarter", label: "Quarter", tick: 1, unitSize: 4 },
  { id: "year", label: "Year", tick: 3, unitSize: 1.5 },
];

const SubscriptionRow = ({ subscription }: { subscription: Subscription }) => {
  const { customer, note, plan, runs, tone } = subscription;
  const start = runs[0]?.start ?? today;
  const end = runs.at(-1)?.end ?? today;

  return (
    <TimelineRow>
      <TimelineRowHeader>
        <span className="truncate">
          <span className="font-medium">{customer}</span>{" "}
          <span className="text-muted-foreground">{plan}</span>
        </span>
      </TimelineRowHeader>
      <TimelineTrack>
        <TimelineCaption time={start} side="before">
          {/* oxlint-disable-next-line react-doctor/no-locale-format-in-render -- built and formatted in one time zone, so server and browser write the same date. */}
          {dates.format(start)}
        </TimelineCaption>
        <TimelineSpan variant="frame" start={start} end={end} tone={tone} />
        {runs.map((run) => (
          <TimelineSpan
            key={run.start}
            start={run.start}
            end={run.end}
            tone={run.tone}
            variant={kinds[run.kind].variant}
          >
            <span className="sr-only">
              {/* oxlint-disable-next-line react-doctor/no-locale-format-in-render -- built and formatted in one time zone, so server and browser write the same dates. */}
              {kinds[run.kind].name}, {dates.formatRange(run.start, run.end)}
            </span>
          </TimelineSpan>
        ))}
        {runs.flatMap((run) =>
          (run.cycles ?? []).map((time) => (
            <TimelineDivider key={time} time={time} tone={run.tone} />
          )),
        )}
        {note === undefined ? null : (
          <TimelineCaption time={end} side="after">
            {note}
          </TimelineCaption>
        )}
      </TimelineTrack>
    </TimelineRow>
  );
};

export default function TimelineSubscriptionsExample() {
  const [zoom, setZoom] = useState("quarter");
  const { tick, unitSize } = zooms.find((option) => option.id === zoom) ?? zooms[0];

  return (
    <Timeline
      start={day(1, 1)}
      end={day(13, 1)}
      unitSize={unitSize}
      initialTime={today}
      className="max-w-4xl gap-related md:[--timeline-label-width:--spacing(48)]"
    >
      <SegmentedControl
        aria-label="Zoom"
        className="self-end"
        render={<RadioGroup value={zoom} onValueChange={setZoom} />}
      >
        {zooms.map((option) => (
          <SegmentedControlItem key={option.id} render={<Radio.Root value={option.id} />}>
            {option.label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <TimelineViewport aria-label="Subscriptions" className="rounded-lg border">
        <TimelineHeader>
          <TimelineCorner>Customer</TimelineCorner>
          <TimelineAxis>
            <TimelineTicks interval="month" step={tick} locale="en-US" />
            <TimelinePin time={today}>Today</TimelinePin>
            <TimelineCursorPin locale="en-US" />
          </TimelineAxis>
        </TimelineHeader>
        <TimelineBody>
          <TimelineGrid interval="month" step={tick} />
          {subscriptions.map((subscription) => (
            <SubscriptionRow key={subscription.customer} subscription={subscription} />
          ))}
          <TimelineLine time={today} />
          <TimelineCursor />
        </TimelineBody>
      </TimelineViewport>
    </Timeline>
  );
}
