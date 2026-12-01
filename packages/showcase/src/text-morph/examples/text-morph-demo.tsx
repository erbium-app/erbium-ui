import { Button } from "@erbium/ui/components/button";
import { TextMorph } from "@erbium/ui/components/text-morph";
import { useState } from "react";

export default function TextMorphExample() {
  const [count, setCount] = useState(10);

  return (
    <div className="flex items-center gap-group">
      <TextMorph aria-live="polite">{count}</TextMorph>
      <Button
        onClick={() => {
          setCount(count + 1);
        }}
      >
        Increment
      </Button>
    </div>
  );
}
