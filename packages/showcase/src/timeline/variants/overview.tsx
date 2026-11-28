import { useState } from "react";
import { useTimeline } from "@erbium-ui/react/timeline";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import {
  Timeline,
  TimelineAxis,
  TimelineBody,
  TimelineCorner,
  TimelineGrid,
  TimelineHeader,
  TimelineLine,
  TimelinePin,
  TimelineProgress,
  TimelineRow,
  TimelineRowHeader,
  TimelineSpan,
  TimelineSpanLabel,
  TimelineTicks,
  TimelineTrack,
  TimelineViewport,
} from "@erbium/ui/components/timeline";

const day = (month: number, date: number) => new Date(2026, month - 1, date).getTime();

const today = day(5, 27);
const dates = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short" });

const groups = [
  {
    name: "Q1",
    projects: [
      {
        end: day(5, 12),
        icon: "smile",
        name: "Onboarding redesign",
        progress: 0.65,
        start: day(2, 9),
      },
    ],
  },
  {
    name: "Q2",
    projects: [
      {
        end: day(5, 31),
        extension: { end: day(6, 8), tone: "error" },
        icon: "message-square",
        name: "Chat integration",
        progress: 0.8,
        start: day(4, 20),
      },
      {
        end: today,
        extension: { end: day(7, 6), tone: "neutral" },
        icon: "database-01",
        name: "Usage data",
        progress: 0.4,
        start: day(4, 6),
      },
      {
        end: day(5, 4),
        icon: "book-open-01",
        name: "Documentation",
        paused: true,
        start: day(4, 8),
      },
      { end: day(7, 20), icon: "link-01", name: "Website links", start: day(6, 8) },
    ],
  },
] as const;

type Project = (typeof groups)[number]["projects"][number];

/** A paused project is barred, and one not yet begun is faded. */
const spanVariant = (paused: boolean, progress: number | undefined) => {
  if (paused) {
    return "barred";
  }

  return progress === undefined ? "faded" : "solid";
};

const TodayButton = () => {
  const { scrollToTime } = useTimeline();

  return (
    <Button
      size="sm"
      variant="outline"
      className="self-end"
      onClick={() => {
        scrollToTime(today, { behavior: "smooth" });
      }}
    >
      Today
    </Button>
  );
};

const ProjectSpans = ({ project }: { project: Project }) => {
  const paused = "paused" in project;
  const progress = "progress" in project ? project.progress : undefined;
  const state = paused ? "paused" : `${Math.round((progress ?? 0) * 100)}% done`;
  const label = `${project.name}, ${dates.formatRange(project.start, project.end)}, ${state}`;

  return (
    <>
      <TimelineSpan
        start={project.start}
        end={project.end}
        variant={spanVariant(paused, progress)}
        render={<button type="button" aria-label={label} />}
      >
        {progress === undefined ? null : <TimelineProgress value={progress} />}
        <TimelineSpanLabel>
          <Icon name={project.icon} />
          {project.name}
        </TimelineSpanLabel>
      </TimelineSpan>
      {"extension" in project ? (
        <TimelineSpan
          start={project.end}
          end={project.extension.end}
          variant="projected"
          tone={project.extension.tone}
        >
          <span className="sr-only">
            {project.extension.tone === "error" ? "Overdue" : "Forecast"} until{" "}
            {dates.format(project.extension.end)}
          </span>
        </TimelineSpan>
      ) : null}
    </>
  );
};

export default function TimelineOverviewExample() {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <Timeline
      size="tall"
      start={day(2, 1)}
      end={day(8, 1)}
      unitSize={8}
      initialTime={today}
      className="max-w-4xl gap-related"
    >
      <TodayButton />
      <TimelineViewport aria-label="Roadmap" className="max-h-112 rounded-lg border">
        <TimelineHeader>
          <TimelineCorner>Project</TimelineCorner>
          <TimelineAxis>
            <TimelineTicks interval="month" locale="en-US" dateFormat={{ month: "long" }} />
            <TimelineTicks interval="week" locale="en-US" centered />
            <TimelinePin time={today}>
              {/* oxlint-disable-next-line react-doctor/no-locale-format-in-render -- built and formatted in one time zone, so server and browser write the same date. */}
              {dates.format(today)}
            </TimelinePin>
          </TimelineAxis>
        </TimelineHeader>
        <TimelineBody>
          <TimelineGrid interval="month" />
          {groups.flatMap((group) => [
            <TimelineRow key={group.name} variant="group">
              <TimelineRowHeader>{group.name} 2026</TimelineRowHeader>
              <TimelineTrack />
            </TimelineRow>,
            ...group.projects.map((project) => (
              <TimelineRow
                key={project.name}
                data-selected={selected === project.name || undefined}
              >
                <TimelineRowHeader>
                  <button
                    type="button"
                    aria-pressed={selected === project.name}
                    className="flex min-w-0 flex-1 items-center gap-related self-stretch text-start outline-none focus-visible:underline"
                    onClick={() => {
                      setSelected(selected === project.name ? null : project.name);
                    }}
                  >
                    <Icon name={project.icon} className="text-muted-foreground" />
                    <span className="truncate">{project.name}</span>
                  </button>
                </TimelineRowHeader>
                <TimelineTrack>
                  <ProjectSpans project={project} />
                </TimelineTrack>
              </TimelineRow>
            )),
          ])}
          <TimelineLine time={today} />
        </TimelineBody>
      </TimelineViewport>
    </Timeline>
  );
}
