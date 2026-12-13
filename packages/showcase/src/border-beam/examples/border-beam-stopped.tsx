import { BorderBeam } from "@erbium/ui/blocks/border-beam";
import { Button } from "@erbium/ui/components/button";
import { useEffect, useState } from "react";

/** How long the example job takes, in milliseconds. */
const jobLength = 2400;

export default function BorderBeamStoppedExample() {
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    // A job ends after `jobLength`; while idle the timer only confirms the idle state.
    const timer = setTimeout(
      () => {
        setGenerating(false);
      },
      generating ? jobLength : 0
    );

    return () => {
      clearTimeout(timer);
    };
  }, [generating]);

  return (
    <Button
      variant="outline"
      className="relative"
      loading={generating}
      onClick={() => {
        setGenerating(true);
      }}
    >
      Generate summary
      <BorderBeam effect="orbit" playback={generating ? "loop" : "stopped"} />
    </Button>
  );
}
