import { Matrix } from "@erbium/ui/components/matrix";
import type { MatrixStatus } from "@erbium/ui/components/matrix";

const statuses: [MatrixStatus, string][] = [
  ["submitted", "Waiting for the model"],
  ["streaming", "Thinking"],
  ["awaiting-input", "Call started"],
  ["input-streaming", "Receiving input"],
  ["input-complete", "Running"],
  ["approval-requested", "Needs approval"],
  ["complete", "Done"],
  ["error", "Failed"],
];

export default function MatrixStatusesExample() {
  return (
    <ul className="grid grid-cols-2 gap-group text-caption sm:grid-cols-4">
      {statuses.map(([status, name]) => (
        <li key={status} className="flex flex-col items-center gap-related">
          <Matrix status={status} className="size-8" />
          <span className="text-muted-foreground">{name}</span>
        </li>
      ))}
    </ul>
  );
}
