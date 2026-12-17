import { CodeBlock } from "@erbium/ui/blocks/code-block";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import type { TraceStatus } from "@erbium/ui/blocks/trace";
import { Button } from "@erbium/ui/components/button";
import { Matrix } from "@erbium/ui/components/matrix";

import { useScriptedRun } from "#trace/run";

interface ToolCall {
  command: string;
  output: string;
  failed?: boolean;
}

const calls: ToolCall[] = [
  { command: "node --version", output: "v24.18.0" },
  { command: "npm --version", output: "11.6.2" },
  {
    command: "pnpm --version",
    failed: true,
    output: "command not found: pnpm",
  },
];

const delays = [900, 900, 900] as const;

const ToolRow = ({ call, running }: { call: ToolCall; running: boolean }) => {
  let status: TraceStatus = "complete";
  let verb = "Ran";

  if (running) {
    status = "input-complete";
    verb = "Running";
  } else if (call.failed === true) {
    status = "error";
    verb = "Failed to run";
  }

  return (
    <TraceCollapsible disabled={running}>
      <TraceCollapsibleTrigger>
        <TraceLine status={status}>
          {running ? (
            <TraceIcon>
              <Matrix status="input-complete" />
            </TraceIcon>
          ) : null}
          <TraceTitle>
            {verb} {call.command}
          </TraceTitle>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        <CodeBlock code={call.output} language="text" wrap />
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
};

export default function TraceToolCallsExample() {
  const { done, replay, run, step } = useScriptedRun(delays);

  return (
    <div key={run} className="flex w-full max-w-sm flex-col gap-group">
      <Trace>
        {calls.slice(0, step + 1).map((call, index) => (
          <ToolRow key={call.command} call={call} running={index === step} />
        ))}
      </Trace>
      {done ? (
        <>
          <p className="text-caption">
            Node 24 and npm 11 are installed. pnpm is not.
          </p>
          <Button
            className="self-start"
            variant="outline"
            size="sm"
            onClick={replay}
          >
            Replay
          </Button>
        </>
      ) : null}
    </div>
  );
}
