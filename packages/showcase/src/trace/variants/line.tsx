import { Trace, TraceLine, TraceTitle } from "@erbium/ui/blocks/trace";

export default function TraceLineExample() {
  return (
    <Trace className="max-w-sm">
      <TraceLine>
        <TraceTitle>Created branch fix/frozen-lockfile</TraceTitle>
      </TraceLine>
    </Trace>
  );
}
