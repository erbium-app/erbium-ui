import {
  Trace,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import type { TraceStatus } from "@erbium/ui/blocks/trace";
import { Button } from "@erbium/ui/components/button";
import { Matrix } from "@erbium/ui/components/matrix";

import { useScriptedRun } from "#trace/run";

const stages: { status: TraceStatus; title: string }[] = [
  { status: "streaming", title: "Thinking" },
  { status: "awaiting-input", title: "Read a file" },
  { status: "input-streaming", title: "Reading src/lib/docs.ts" },
  { status: "input-complete", title: "Reading src/lib/docs.ts" },
  { status: "complete", title: "Read src/lib/docs.ts" },
];

const delays = [2400, 1600, 1800, 2400];

export default function MatrixTraceExample() {
  const { replay, run, step } = useScriptedRun(delays);
  // One delay fewer than stages, so the run stops on the last one.
  const stage = stages[step];

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-group">
      <Trace key={run}>
        <TraceLine status={stage.status}>
          {stage.status === "complete" ? null : (
            <TraceIcon>
              <Matrix status={stage.status} />
            </TraceIcon>
          )}
          <TraceTitle>{stage.title}</TraceTitle>
        </TraceLine>
      </Trace>
      <Button variant="outline" size="sm" onClick={replay}>
        Replay
      </Button>
    </div>
  );
}
