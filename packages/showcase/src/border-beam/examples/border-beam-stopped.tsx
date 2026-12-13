import { BorderBeam } from "@erbium/ui/blocks/border-beam";
import { Button } from "@erbium/ui/components/button";
import type { ButtonState } from "@erbium/ui/components/button";
import { useAsyncDebouncer } from "@tanstack/react-pacer/async-debouncer";
import { useState } from "react";

export default function BorderBeamStoppedExample() {
  const [state, setState] = useState<ButtonState>("idle");

  const job = useAsyncDebouncer(
    async () => {
      // An app starts its job here; the debouncer's wait stands in for the job's length.
    },
    { wait: 2400 }
  );

  // The beam sits beside the button: Button fades its label out while loading.
  return (
    <span className="relative inline-flex rounded-lg">
      <Button
        variant="outline"
        successLabel="Summary ready"
        onStateChange={setState}
        onClick={async () => {
          await job.maybeExecute();
        }}
      >
        Generate summary
      </Button>
      <BorderBeam
        effect="orbit"
        playback={state === "loading" ? "loop" : "stopped"}
      />
    </span>
  );
}
