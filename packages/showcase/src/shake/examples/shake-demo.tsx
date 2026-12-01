import { Button } from "@erbium/ui/components/button";
import { shake } from "@erbium/ui/lib/shake";
import { useRef } from "react";

export default function ShakeExample() {
  const ref = useRef<HTMLButtonElement>(null);

  return (
    <Button
      ref={ref}
      variant="error"
      onClick={() => {
        shake(ref.current);
      }}
    >
      Replay error feedback
    </Button>
  );
}
