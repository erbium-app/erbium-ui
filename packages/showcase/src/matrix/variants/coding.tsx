import {
  Trace,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import type { TraceStatus } from "@erbium/ui/blocks/trace";
import { Button } from "@erbium/ui/components/button";
import { Matrix } from "@erbium/ui/components/matrix";
import type { MatrixActivity } from "@erbium/ui/components/matrix";

import { useScriptedRun } from "#trace/run";

interface Step {
  activity?: MatrixActivity;
  /** Waits for the reader's approval before it runs. */
  approval?: string;
  running: string;
  done: string;
  failed?: boolean;
}

const steps: Step[] = [
  {
    activity: "plan",
    running: "Planning the fix",
    done: "Planned 3 steps",
  },
  {
    activity: "search",
    running: "Searching for safeRedirect",
    done: "Found 4 matches",
  },
  {
    activity: "read",
    running: "Reading lib/auth/redirect.ts",
    done: "Read lib/auth/redirect.ts",
  },
  {
    activity: "edit",
    running: "Editing lib/auth/redirect.ts",
    done: "Edited lib/auth/redirect.ts",
  },
  {
    activity: "command",
    running: "Running pnpm test",
    done: "pnpm test failed",
    failed: true,
  },
  {
    activity: "subagent",
    running: "A subagent is reviewing the diff",
    done: "Reviewed the diff",
  },
  {
    activity: "compact",
    running: "Compacting the conversation",
    done: "Compacted the conversation",
  },
  {
    activity: "command",
    approval: "Push to origin?",
    running: "Pushing to origin",
    done: "Pushed to origin",
  },
];

// Each step is a beat, and one that needs approval has two.
const beats = steps.flatMap((step) =>
  step.approval === undefined
    ? [{ step, status: "input-complete" as const }]
    : [
        { step, status: "approval-requested" as const },
        { step, status: "input-complete" as const },
      ]
);

const delays = beats.map(() => 2400);

export default function MatrixCodingAgentExample() {
  const { done, replay, run, step: beat } = useScriptedRun(delays);
  const current = beats[beat];

  const shown =
    current === undefined ? steps.length : steps.indexOf(current.step) + 1;

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-group">
      <Trace key={run}>
        {steps.slice(0, shown).map((step) => {
          const live = current?.step === step;
          let status: TraceStatus = step.failed === true ? "error" : "complete";
          let title = step.done;

          if (live) {
            ({ status } = current);
            title =
              status === "approval-requested"
                ? (step.approval ?? step.running)
                : step.running;
          }

          return (
            <TraceLine key={step.running} status={status}>
              {live ? (
                <TraceIcon>
                  <Matrix status={status} activity={step.activity} />
                </TraceIcon>
              ) : null}
              <TraceTitle>{title}</TraceTitle>
            </TraceLine>
          );
        })}
      </Trace>
      {done ? (
        <div className="flex items-center gap-related text-caption">
          <Matrix status="complete" />
          Fixed the redirect
        </div>
      ) : null}
      <Button variant="outline" size="sm" onClick={replay}>
        Replay
      </Button>
    </div>
  );
}
