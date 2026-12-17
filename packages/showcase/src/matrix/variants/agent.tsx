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
    activity: "connect",
    running: "Connecting to your workspace",
    done: "Connected to your workspace",
  },
  {
    running: "Looking up your orders",
    done: "Found 2 orders",
  },
  {
    activity: "web",
    running: "Searching the web",
    done: "Searched the web",
  },
  {
    activity: "read",
    running: "Reading the return policy",
    done: "Read the return policy",
  },
  {
    activity: "image",
    running: "Drawing the return label",
    done: "Drew the return label",
  },
  {
    activity: "subagent",
    running: "Asking the billing agent",
    done: "Heard from the billing agent",
  },
  {
    activity: "edit",
    running: "Writing the reply",
    done: "Wrote the reply",
  },
  {
    approval: "Refund $42.00?",
    running: "Sending the refund",
    done: "Refund sent",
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

export default function MatrixAgentAppExample() {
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
          Your return is on its way
        </div>
      ) : null}
      <Button variant="outline" size="sm" onClick={replay}>
        Replay
      </Button>
    </div>
  );
}
