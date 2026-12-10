import { StepIndicator } from "@erbium/ui/blocks/step-indicator";
import { Button } from "@erbium/ui/components/button";
import { useState } from "react";

export default function StepIndicatorMaxVisibleExample() {
  const [photo, setPhoto] = useState(0);
  const [count, setCount] = useState(12);

  const removePhoto = () => {
    setCount(count - 1);
    setPhoto(Math.min(photo, count - 2));
  };

  return (
    <div className="flex flex-col items-center gap-group">
      <StepIndicator
        variant="dots"
        count={count}
        maxVisible={7}
        value={photo}
        onValueChange={setPhoto}
        aria-label="Photos"
      />
      <p className="text-control tabular-nums">
        {photo + 1} of {count}
      </p>
      <div className="flex gap-related">
        <Button variant="outline" disabled={count === 1} onClick={removePhoto}>
          Remove
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setCount(count + 1);
          }}
        >
          Add
        </Button>
      </div>
    </div>
  );
}
