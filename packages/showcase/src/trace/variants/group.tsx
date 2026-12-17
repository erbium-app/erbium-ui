import { Trace, TraceLine, TraceTitle } from "@erbium/ui/blocks/trace";

export default function TraceGroupExample() {
  return (
    <Trace className="max-w-sm">
      <TraceLine>
        <TraceTitle>Searched for minimumReleaseAge</TraceTitle>
      </TraceLine>
      <TraceLine>
        <TraceTitle>Read pnpm-workspace.yaml</TraceTitle>
      </TraceLine>
      <TraceLine>
        <TraceTitle>Ran pnpm install</TraceTitle>
      </TraceLine>
    </Trace>
  );
}
