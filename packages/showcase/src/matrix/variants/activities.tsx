import { Matrix } from "@erbium/ui/components/matrix";
import type { MatrixActivity } from "@erbium/ui/components/matrix";

const activities: [MatrixActivity, string][] = [
  ["read", "Reading"],
  ["search", "Searching"],
  ["edit", "Editing"],
  ["command", "Running a command"],
  ["web", "Browsing the web"],
  ["subagent", "Subagents"],
  ["plan", "Planning"],
  ["compact", "Compacting"],
  ["image", "Making an image"],
  ["connect", "Connecting"],
];

export default function MatrixActivitiesExample() {
  return (
    <ul className="grid grid-cols-2 gap-group text-caption sm:grid-cols-5">
      {activities.map(([activity, name]) => (
        <li key={activity} className="flex flex-col items-center gap-related">
          <Matrix
            status="input-complete"
            activity={activity}
            className="size-8"
          />
          <span className="text-muted-foreground">{name}</span>
        </li>
      ))}
    </ul>
  );
}
