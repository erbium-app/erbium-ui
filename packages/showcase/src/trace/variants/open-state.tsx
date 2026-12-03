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
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import { useState } from "react";

export default function TraceOpenStateExample() {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-group">
      <Trace>
        <TraceCollapsible defaultOpen>
          <TraceCollapsibleTrigger>
            <TraceLine>
              <TraceIcon>
                <Icon name="code" />
              </TraceIcon>
              <TraceTitle>Ran node --version</TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            <CodeBlock code="v24.18.0" language="text" />
          </TraceCollapsibleContent>
        </TraceCollapsible>
        <TraceCollapsible open={open} onOpenChange={setOpen}>
          <TraceCollapsibleTrigger>
            <TraceLine>
              <TraceIcon>
                <Icon name="code" />
              </TraceIcon>
              <TraceTitle>Ran pnpm --version</TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            <CodeBlock code="10.33.4" language="text" />
          </TraceCollapsibleContent>
        </TraceCollapsible>
      </Trace>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setOpen(!open);
        }}
      >
        {open ? "Hide" : "Show"} the pnpm output
      </Button>
    </div>
  );
}
