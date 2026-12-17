import { Button } from "@erbium/ui/components/button";
import { Matrix } from "@erbium/ui/components/matrix";
import type { MatrixSync } from "@erbium/ui/components/matrix";

import { useScriptedRun } from "#trace/run";

const settled: [MatrixSync, string] = ["ready", "Up to date"];

// A write made while the connection drops and comes back.
const beats: [MatrixSync, string][] = [
  ["loading", "Loading tasks"],
  settled,
  ["offline", "You are offline"],
  ["queued", "1 change waiting"],
  ["retrying", "Reconnecting"],
  ["persisting", "Saving your change"],
  ["receiving", "Getting new changes"],
  settled,
];

const delays = [2200, 2200, 2200, 2200, 2200, 2200, 2200];

export default function MatrixOfflineWriteExample() {
  const { replay, step } = useScriptedRun(delays);
  // One delay fewer than beats, so the run stops on the last one.
  const [sync, text] = beats[step] ?? settled;

  return (
    <div className="flex flex-col items-start gap-group">
      <output className="flex items-center gap-related text-caption">
        <Matrix sync={sync} />
        {text}
      </output>
      <Button variant="outline" size="sm" onClick={replay}>
        Replay
      </Button>
    </div>
  );
}
