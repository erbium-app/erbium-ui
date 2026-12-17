import { Matrix } from "@erbium/ui/blocks/matrix";
import { Button } from "@erbium/ui/components/button";
import { useState } from "react";

export default function MatrixPlaybackExample() {
  const [saved, setSaved] = useState(0);

  return (
    <div className="flex flex-col items-center gap-group">
      {/* A new key plays a finished cycle again. */}
      <Matrix
        key={saved}
        motion="bloom"
        playback={saved === 0 ? "stopped" : "once"}
        className="size-8 text-success"
      />
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setSaved((count) => count + 1);
        }}
      >
        Save
      </Button>
    </div>
  );
}
