import { isResponseBusy } from "@erbium-ui/react/streaming-response";
import { Matrix } from "@erbium/ui/blocks/matrix";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import { Button } from "@erbium/ui/components/button";
import { useCallback, useEffect, useState } from "react";

import { useSimulatedReply } from "#streaming";

const thought =
  "The build log shows install and compile finish in under a minute. Image optimization takes almost four, and it reruns on every deploy because its cache key includes the commit hash.";

export default function TraceThinkingExample() {
  const { reasoning, start, status } = useSimulatedReply();
  const [open, setOpen] = useState<boolean>();
  const running = isResponseBusy(status);
  const done = !running && reasoning !== "";

  const think = useCallback(() => {
    void start("", { interval: 40, reasoning: thought });
  }, [start]);

  useEffect(() => {
    think();
  }, [think]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-group">
      <Trace>
        <TraceCollapsible
          disabled={reasoning.length === 0}
          open={open ?? running}
          onOpenChange={setOpen}
        >
          <TraceCollapsibleTrigger>
            <TraceLine status={running ? "streaming" : "completed"}>
              {running ? (
                <TraceIcon>
                  <Matrix motion="spiral" />
                </TraceIcon>
              ) : null}
              <TraceTitle>{running ? "Thinking" : "Thought"}</TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent className="whitespace-pre-wrap">
            {reasoning}
          </TraceCollapsibleContent>
        </TraceCollapsible>
      </Trace>
      {done ? (
        <>
          <p className="text-caption">
            Image optimization is the bottleneck. Key its cache on the lockfile
            and the image directory instead of the commit hash.
          </p>
          <Button
            className="self-start"
            variant="outline"
            size="sm"
            onClick={() => {
              setOpen(undefined);
              think();
            }}
          >
            Replay
          </Button>
        </>
      ) : null}
    </div>
  );
}
