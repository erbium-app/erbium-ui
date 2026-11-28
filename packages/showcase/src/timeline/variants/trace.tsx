import { useState } from "react";
import { Icon } from "@erbium/ui/components/icon";
import {
  Timeline,
  TimelineAxis,
  TimelineBody,
  TimelineCaption,
  TimelineCorner,
  TimelineGrid,
  TimelineHeader,
  TimelineRow,
  TimelineRowHeader,
  TimelineSpan,
  TimelineTicks,
  TimelineTrack,
  TimelineViewport,
} from "@erbium/ui/components/timeline";

// Milliseconds from the start of the run. A step with no end is still going.
const now = 8200;

const steps = [
  { depth: 0, icon: "bot", name: "Agent run", start: 0, tone: "neutral" },
  { depth: 1, end: 1400, icon: "sparkles", name: "Plan", start: 0, tone: "neutral" },
  { depth: 1, end: 3100, icon: "search-01", name: "Search files", start: 1400, tone: "neutral" },
  { depth: 2, end: 2300, icon: "file-text", name: "Read config", start: 1600, tone: "neutral" },
  { depth: 2, end: 3000, icon: "file-code", name: "Read source", start: 2000, tone: "neutral" },
  { depth: 1, end: 5200, icon: "pencil", name: "Edit", start: 3100, tone: "neutral" },
  { depth: 1, end: 6600, icon: "play", name: "Run tests", start: 5200, tone: "error" },
  { depth: 1, icon: "sparkles", name: "Fix", start: 6600, tone: "neutral" },
] as const;

const seconds = (milliseconds: number) => `${(milliseconds / 1000).toFixed(1)}s`;

const statusOf = (failed: boolean, running: boolean) => {
  if (failed) {
    return ", failed";
  }

  return running ? ", running" : "";
};

export default function TimelineTraceExample() {
  const [selected, setSelected] = useState("Run tests");

  return (
    <Timeline
      start={0}
      end={10_000}
      className="max-w-3xl [--timeline-label-width:--spacing(36)] sm:[--timeline-label-width:--spacing(48)]"
    >
      <TimelineViewport aria-label="Agent trace" className="rounded-lg border">
        <TimelineHeader>
          <TimelineCorner>Step</TimelineCorner>
          <TimelineAxis>
            <TimelineTicks format={(time) => `${time / 1000}s`} />
          </TimelineAxis>
        </TimelineHeader>
        <TimelineBody>
          <TimelineGrid />
          {steps.map((step) => {
            const end = "end" in step ? step.end : undefined;
            const duration = seconds((end ?? now) - step.start);

            const status = statusOf(step.tone === "error", end === undefined);

            return (
              <TimelineRow key={step.name} data-selected={selected === step.name || undefined}>
                <TimelineRowHeader depth={step.depth}>
                  <button
                    type="button"
                    aria-pressed={selected === step.name}
                    aria-label={`${step.name}, ${duration}${status}`}
                    className="flex min-w-0 flex-1 items-center gap-related self-stretch text-start outline-none focus-visible:underline"
                    onClick={() => {
                      setSelected(step.name);
                    }}
                  >
                    <Icon
                      name={step.tone === "error" ? "triangle-alert" : step.icon}
                      className={step.tone === "error" ? "text-error" : "text-muted-foreground"}
                    />
                    <span className="truncate">{step.name}</span>
                  </button>
                </TimelineRowHeader>
                <TimelineTrack>
                  <TimelineSpan
                    start={step.start}
                    end={end ?? now}
                    tone={step.tone}
                    className={end === undefined ? "animate-pulse motion-reduce:animate-none" : ""}
                  />
                  <TimelineCaption time={end ?? now} side="after">
                    {duration}
                  </TimelineCaption>
                </TimelineTrack>
              </TimelineRow>
            );
          })}
        </TimelineBody>
      </TimelineViewport>
    </Timeline>
  );
}
