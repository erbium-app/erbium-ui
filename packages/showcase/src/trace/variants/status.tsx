import { Matrix } from "@erbium/ui/blocks/matrix";
import {
  Trace,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";

export default function TraceStatusExample() {
  return (
    <Trace className="max-w-sm">
      <TraceLine status="completed">
        <TraceTitle>Ran pnpm install</TraceTitle>
      </TraceLine>
      <TraceLine status="failed">
        <TraceTitle>Failed to run pnpm lint</TraceTitle>
      </TraceLine>
      <TraceLine status="running">
        <TraceIcon>
          <Matrix motion="columns" />
        </TraceIcon>
        <TraceTitle>Running pnpm build</TraceTitle>
        <TraceDescription>12s</TraceDescription>
      </TraceLine>
      <TraceLine status="streaming">
        <TraceIcon>
          <Matrix motion="scan" />
        </TraceIcon>
        <TraceTitle>Preparing read</TraceTitle>
        <TraceDescription className="font-mono">
          {'{"path":"src/'}
        </TraceDescription>
      </TraceLine>
    </Trace>
  );
}
