import { Matrix } from "@erbium/ui/blocks/matrix";
import type { MatrixProps } from "@erbium/ui/blocks/matrix";
import { Button } from "@erbium/ui/components/button";

import { useScriptedRun } from "#trace/run";

interface Beat extends MatrixProps {
  text: string;
}

const settled: Beat = {
  className: "text-success",
  motion: "pulse",
  playback: "once",
  text: "Up to date",
};

// A write made while the connection drops and comes back.
const beats: Beat[] = [
  { motion: "spin", text: "Loading tasks" },
  settled,
  { className: "text-warning", motion: "crescent", text: "You are offline" },
  { motion: "drop", text: "1 change waiting" },
  { className: "text-warning", motion: "metronome", text: "Reconnecting" },
  { className: "text-info", motion: "rise", text: "Saving your change" },
  { className: "text-info", motion: "fall", text: "Getting new changes" },
  settled,
];

// One delay fewer than beats, so the run stops on the last one.
const delays = beats.slice(1).map(() => 2400);

export default function MatrixSyncExample() {
  const { replay, step } = useScriptedRun(delays);
  const { text, ...matrix } = beats[step] ?? settled;

  return (
    <div className="flex flex-col items-start gap-group">
      <output className="flex items-center gap-related text-caption">
        <Matrix {...matrix} />
        {text}
      </output>
      <Button variant="outline" size="sm" onClick={replay}>
        Replay
      </Button>
    </div>
  );
}
