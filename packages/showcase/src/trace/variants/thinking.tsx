import { useTextStream } from "@erbium/ui/blocks/streaming-response";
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
import { Icon } from "@erbium/ui/components/icon";
import { useCallback, useEffect, useState } from "react";

import { simulateStream } from "../../streaming";

const thought =
  "The build log shows install and compile finish in under a minute. Image optimization takes almost four, and it reruns on every deploy because its cache key includes the commit hash.";

export default function TraceThinkingExample() {
  const { start, status, text } = useTextStream();
  const [open, setOpen] = useState<boolean>();
  const running = status === "pending" || status === "streaming";

  const think = useCallback(() => {
    void start((signal) => simulateStream(thought, { interval: 40, signal }));
  }, [start]);

  useEffect(() => {
    think();
  }, [think]);

  const line = (
    <TraceLine status={running ? "running" : undefined}>
      <TraceIcon>
        <Icon name="sparkles" />
      </TraceIcon>
      <TraceTitle>{running ? "Thinking" : "Thought"}</TraceTitle>
    </TraceLine>
  );

  return (
    <div className="flex w-full max-w-sm flex-col gap-group">
      <Trace>
        {text.length === 0 ? (
          line
        ) : (
          <TraceCollapsible open={open ?? running} onOpenChange={setOpen}>
            <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
            <TraceCollapsibleContent className="whitespace-pre-wrap">
              {text}
            </TraceCollapsibleContent>
          </TraceCollapsible>
        )}
      </Trace>
      {status === "complete" ? (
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
