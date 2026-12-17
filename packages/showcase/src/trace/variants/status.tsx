import { Matrix } from "@erbium/ui/blocks/matrix";
import {
  Trace,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";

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
          <Matrix motion="columns" />
        </TraceIcon>
        <TraceTitle>Running pnpm build</TraceTitle>
      </TraceLine>
      <TraceLine status="awaiting-input">
        <TraceIcon>
          <Matrix motion="bubble" />
        </TraceIcon>
        <TraceTitle>Run pnpm test</TraceTitle>
      </TraceLine>
    </Trace>
  );
}
