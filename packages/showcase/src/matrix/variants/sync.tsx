import { Matrix } from "@erbium/ui/components/matrix";
import type { MatrixSync } from "@erbium/ui/components/matrix";

const states: [MatrixSync, string][] = [
  ["idle", "Not started"],
  ["loading", "First load"],
  ["ready", "Up to date"],
  ["receiving", "Receiving"],
  ["persisting", "Saving"],
  ["queued", "Queued"],
  ["offline", "Offline"],
  ["retrying", "Retrying"],
  ["reloading", "Reloading"],
  ["rolled-back", "Rolled back"],
  ["error", "Failed"],
];

export default function MatrixSyncExample() {
  return (
    <ul className="grid grid-cols-2 gap-group text-caption sm:grid-cols-4">
      {states.map(([sync, name]) => (
        <li key={sync} className="flex flex-col items-center gap-related">
          <Matrix sync={sync} className="size-8" />
          <span className="text-muted-foreground">{name}</span>
        </li>
      ))}
    </ul>
  );
}
