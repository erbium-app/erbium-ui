import { Truncate } from "@erbium/ui/components/truncate";

export default function TruncateDemoExample() {
  return (
    <div className="w-56 max-w-full min-w-24 resize-x overflow-hidden border-e border-dashed pe-2">
      <Truncate>Quarterly planning notes for the design team</Truncate>
    </div>
  );
}
