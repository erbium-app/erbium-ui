import { Truncate, TruncateMiddle } from "@erbium/ui/components/truncate";

export default function TruncateTooltipExample() {
  return (
    <div className="flex w-48 flex-col gap-tight text-control">
      <Truncate tooltip>Inbox</Truncate>
      <Truncate tooltip>Quarterly planning notes for the design team</Truncate>
      <TruncateMiddle text="customer-interview-recording-march.mp4" tooltip />
    </div>
  );
}
