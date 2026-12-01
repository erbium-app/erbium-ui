import { Control } from "@erbium/ui/components/control";
import { useState } from "react";

export default function ControlActionExample() {
  const [reset, setReset] = useState(false);

  return (
    <Control.Action
      label={reset ? "Settings reset" : "Reset settings"}
      className="w-72"
      onClick={() => {
        setReset(true);
      }}
    />
  );
}
