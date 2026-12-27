import type { SessionItem } from "@erbium-ui/react/session";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleTrigger,
  TraceCollapsibleContent,
  TraceItem,
} from "@erbium/ui/blocks/trace";
import { Button } from "@erbium/ui/components/button";

import { useScriptedRun } from "#trace/run";

const delays = [1200, 1200, 1200];

const calls = [
  { id: "node", name: "node --version", status: "completed", text: "v24.0.0" },
  { id: "npm", name: "npm --version", status: "completed", text: "11.0.0" },
  {
    id: "pnpm",
    name: "pnpm --version",
    status: "failed",
    text: "Command not found",
  },
] as const;

export default function TraceToolCallsExample() {
  const { step, done, replay, run } = useScriptedRun(delays);

  return (
    <div className="flex w-full max-w-sm flex-col gap-group">
      <Trace key={run}>
        {calls.slice(0, step + 1).map((call, index) => {
          const base = {
            attemptId: "a",
            itemId: call.id,
            kind: "Tool" as const,
          };

          const row: SessionItem =
            index === step
              ? { ...base, status: "running" }
              : {
                  ...base,
                  status: call.status,
                  item: { _tag: "Tool", ...call },
                };

          return (
            <TraceCollapsible key={call.id} disabled={!row.item}>
              <TraceCollapsibleTrigger>
                <TraceItem row={row} />
              </TraceCollapsibleTrigger>
              <TraceCollapsibleContent>{call.text}</TraceCollapsibleContent>
            </TraceCollapsible>
          );
        })}
      </Trace>
      {done ? (
        <Button size="sm" variant="outline" onClick={replay}>
          Replay
        </Button>
      ) : null}
    </div>
  );
}
