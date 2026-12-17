import {
  Trace,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import { Matrix } from "@erbium/ui/components/matrix";

export default function TraceStatusExample() {
  return (
    <Trace className="max-w-sm">
      <TraceLine>
        <TraceTitle>Ran pnpm install</TraceTitle>
      </TraceLine>
      <TraceLine status="error">
        <TraceTitle>Failed to run pnpm lint</TraceTitle>
      </TraceLine>
      <TraceLine status="input-complete">
        <TraceIcon>
          <Matrix status="input-complete" />
        </TraceIcon>
        <TraceTitle>Running pnpm build</TraceTitle>
      </TraceLine>
      <TraceLine status="awaiting-input">
        <TraceIcon>
          <Matrix status="awaiting-input" />
        </TraceIcon>
        <TraceTitle>Run pnpm test</TraceTitle>
      </TraceLine>
    </Trace>
  );
}
