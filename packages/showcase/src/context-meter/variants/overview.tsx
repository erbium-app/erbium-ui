import { ContextMeter } from "@erbium/ui/blocks/context-meter";
import { Button } from "@erbium/ui/components/button";
import { useState } from "react";

const limit = 200_000;

export default function ContextMeterExample() {
  const [used, setUsed] = useState(168_000);

  return (
    <div className="flex items-center gap-related">
      <ContextMeter used={used} limit={limit}>
        <p className="text-muted-foreground">
          Older messages are summarized when it is full.
        </p>
        <Button
          size="sm"
          variant="outline"
          disabled={used < 40_000}
          onClick={() => {
            setUsed(24_000);
          }}
        >
          Compact now
        </Button>
      </ContextMeter>
      <Button
        size="sm"
        variant="outline"
        disabled={used >= limit}
        onClick={() => {
          setUsed((value) => Math.min(value + 24_000, limit));
        }}
      >
        Add a message
      </Button>
    </div>
  );
}
