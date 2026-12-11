import { useEventListener } from "@erbium/ui/hooks/use-event-listener";
import { useState } from "react";

export default function UseEventListenerExample() {
  const [pasted, setPasted] = useState("");

  useEventListener(
    () => document,
    "paste",
    (event) => {
      setPasted(event.clipboardData?.getData("text/plain").trim() ?? "");
    }
  );

  return (
    <p aria-live="polite" className="line-clamp-3 w-80 max-w-full text-center">
      {pasted === "" ? "Paste some text anywhere on this page." : pasted}
    </p>
  );
}
