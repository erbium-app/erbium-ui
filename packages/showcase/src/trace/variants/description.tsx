import {
  Trace,
  TraceDescription,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";

export default function TraceDescriptionExample() {
  return (
    <Trace className="max-w-sm">
      <TraceLine>
        <TraceTitle>
          Edited components/settings/notification-preferences-form.tsx
        </TraceTitle>
        <TraceDescription className="font-mono" dir="ltr">
          +48 −12
        </TraceDescription>
      </TraceLine>
      <TraceLine>
        <TraceTitle>Ran pnpm test</TraceTitle>
        <TraceDescription>14s</TraceDescription>
      </TraceLine>
      <TraceLine>
        <TraceTitle>Searched for useComposerSession</TraceTitle>
        <TraceDescription>8 results</TraceDescription>
      </TraceLine>
    </Trace>
  );
}
