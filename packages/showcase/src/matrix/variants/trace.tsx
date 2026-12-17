import { Matrix } from "@erbium/ui/blocks/matrix";
import type { MatrixProps } from "@erbium/ui/blocks/matrix";
import {
  Trace,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import type { TraceStatus } from "@erbium/ui/blocks/trace";
import { Button } from "@erbium/ui/components/button";

import { useScriptedRun } from "#trace/run";

interface Step {
  matrix: MatrixProps;
  running: string;
  done: string;
  /** The row's status once the step ends. */
  result?: TraceStatus;
}

const steps: Step[] = [
  {
    done: "Planned 3 steps",
    matrix: { motion: "stack" },
    running: "Planning the fix",
  },
  {
    done: "Found 4 matches",
    matrix: { motion: "radar" },
    running: "Searching for safeRedirect",
  },
  {
    done: "Read lib/auth/redirect.ts",
    matrix: { motion: "scan" },
    running: "Reading lib/auth/redirect.ts",
  },
  {
    done: "Edited lib/auth/redirect.ts",
    matrix: { motion: "sweep" },
    running: "Editing lib/auth/redirect.ts",
  },
  {
    done: "pnpm test failed",
    matrix: { motion: "columns" },
    result: "error",
    running: "Running pnpm test",
  },
  {
    done: "Reviewed the diff",
    matrix: { motion: "split" },
    running: "Two subagents are reviewing the diff",
  },
  {
    done: "Compacted the conversation",
    matrix: { motion: "squeeze" },
    running: "Compacting the conversation",
  },
];

const delays = steps.map(() => 2400);

export default function MatrixTraceExample() {
  const { replay, run, step: current } = useScriptedRun(delays);

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-group">
      <Trace key={run}>
        {steps
          .slice(0, current + 1)
          .map(({ done, matrix, result = "complete", running }, index) => {
            const live = index === current;

            return (
              <TraceLine
                key={running}
                status={live ? "input-complete" : result}
              >
                {live ? (
                  <TraceIcon>
                    <Matrix {...matrix} />
                  </TraceIcon>
                ) : null}
                <TraceTitle>{live ? running : done}</TraceTitle>
              </TraceLine>
            );
          })}
      </Trace>
      <Button variant="outline" size="sm" onClick={replay}>
        Replay
      </Button>
    </div>
  );
}
