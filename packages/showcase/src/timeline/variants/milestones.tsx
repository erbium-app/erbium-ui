import { HoverCard, HoverCardContent, HoverCardTrigger } from "@erbium/ui/components/hover-card";
import { Icon } from "@erbium/ui/components/icon";
import {
  Timeline,
  TimelineAxis,
  TimelineBody,
  TimelineCaption,
  TimelineCursor,
  TimelineCursorPin,
  TimelineDiamond,
  TimelineGrid,
  TimelineHeader,
  TimelineLine,
  TimelineMilestone,
  TimelinePin,
  TimelineRow,
  TimelineSpan,
  TimelineTicks,
  TimelineTrack,
  TimelineViewport,
} from "@erbium/ui/components/timeline";

const day = (month: number, date: number) => new Date(2026, month - 1, date).getTime();

const today = day(2, 27);
const dates = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short" });

const projects = [
  { end: day(3, 25), icon: "cpu", milestones: [], name: "Mobile app", start: day(1, 20) },
  {
    end: day(5, 6),
    icon: "shield-01",
    milestones: [
      { done: 3, name: "Proof of concept", time: day(2, 20), total: 3 },
      { done: 4, name: "Internal release", time: day(3, 20), total: 5 },
      { done: 1, name: "Private beta", time: day(4, 22), total: 4 },
    ],
    name: "Security improvements",
    start: day(2, 14),
  },
  { end: day(3, 28), icon: "sparkles", milestones: [], name: "Search", start: day(1, 29) },
] as const;

export default function TimelineMilestonesExample() {
  return (
    <Timeline
      size="stacked"
      start={day(1, 1)}
      end={day(6, 1)}
      unitSize={7}
      initialTime={today}
      className="max-w-4xl"
    >
      <TimelineViewport aria-label="Milestones" className="rounded-lg border">
        <TimelineHeader>
          <TimelineAxis>
            <TimelineTicks interval="month" locale="en-US" />
            <TimelineTicks interval="week" locale="en-US" centered />
            <TimelinePin time={today}>{dates.format(today)}</TimelinePin>
            <TimelineCursorPin locale="en-US" />
          </TimelineAxis>
        </TimelineHeader>
        <TimelineBody>
          <TimelineGrid interval="month" />
          {projects.map((project) => (
            <TimelineRow key={project.name}>
              <TimelineTrack>
                <TimelineCaption time={project.start} side="above" className="text-foreground">
                  <Icon name={project.icon} />
                  {project.name}
                </TimelineCaption>
                <TimelineSpan start={project.start} end={project.end}>
                  <span className="sr-only">{dates.formatRange(project.start, project.end)}</span>
                </TimelineSpan>
                {project.milestones.map((milestone) => (
                  <TimelineMilestone
                    key={milestone.name}
                    time={milestone.time}
                    tone={milestone.time > today ? "warning" : "neutral"}
                  >
                    <HoverCard>
                      <HoverCardTrigger
                        render={
                          <TimelineDiamond
                            render={
                              <button
                                type="button"
                                aria-label={`${milestone.name}, ${dates.format(milestone.time)}`}
                              />
                            }
                          />
                        }
                      />
                      <HoverCardContent side="top" className="flex w-auto flex-col gap-1">
                        <span className="font-medium">{milestone.name}</span>
                        <span className="text-muted-foreground tabular-nums">
                          {milestone.done} of {milestone.total} issues ·{" "}
                          {dates.format(milestone.time)}
                        </span>
                      </HoverCardContent>
                    </HoverCard>
                  </TimelineMilestone>
                ))}
                {project.milestones.map((milestone) => (
                  <TimelineCaption key={milestone.name} time={milestone.time} side="below">
                    {milestone.name}
                  </TimelineCaption>
                ))}
              </TimelineTrack>
            </TimelineRow>
          ))}
          <TimelineLine time={today} />
          <TimelineCursor />
        </TimelineBody>
      </TimelineViewport>
    </Timeline>
  );
}
