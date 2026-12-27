import { CodeBlock } from "@erbium/ui/blocks/code-block";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";

const error = `$ pnpm dev
Error: listen EADDRINUSE: address already in use :::3000`;

export default function TraceCollapsibleExample() {
  return (
    <Trace className="max-w-md">
      <TraceCollapsible>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceTitle>Ran node --version</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <CodeBlock code={"$ node --version\nv24.18.0"} language="text" wrap />
        </TraceCollapsibleContent>
      </TraceCollapsible>
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine status="failed">
            <TraceTitle>Failed to run pnpm dev</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <CodeBlock code={error} language="text" wrap />
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
