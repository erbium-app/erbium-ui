import { BorderBeam } from "@erbium/ui/blocks/border-beam";
import { StatefulButton } from "@erbium/ui/components/stateful-button";
import type { StatefulButtonState } from "@erbium/ui/components/stateful-button";
import { useAsyncDebouncer } from "@tanstack/react-pacer/async-debouncer";
import { useState } from "react";

export default function BorderBeamStoppedExample() {
  const [state, setState] = useState<StatefulButtonState>("idle");

  const job = useAsyncDebouncer(
    async () => {
      // An app starts its job here; the debouncer's wait stands in for the job's length.
    },
    { wait: 2400 }
  );

  // The beam sits beside the button: StatefulButton fades its label out while loading.
  return (
    <span className="relative inline-flex rounded-lg">
      <StatefulButton
        variant="outline"
        successLabel="Summary ready"
        onStateChange={setState}
        onClick={async () => {
          await job.maybeExecute();
        }}
      >
        Generate summary
      </StatefulButton>
      <BorderBeam
        effect="orbit"
        playback={state === "loading" ? "loop" : "stopped"}
      />
    </span>
  );
}
