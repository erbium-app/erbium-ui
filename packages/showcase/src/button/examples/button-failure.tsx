import { Button } from "@erbium/ui/components/button";
import { useAsyncDebouncer } from "@tanstack/react-pacer/async-debouncer";
import { useId, useState } from "react";

export default function ButtonFailureExample() {
  const messageId = useId();
  const [message, setMessage] = useState("");

  const request = useAsyncDebouncer(
    async () => {
      // An app sends its request here; the debouncer's wait stands in for the request's latency.
    },
    { wait: 1200 }
  );

  return (
    <div className="flex flex-col items-start gap-related">
      <Button
        aria-describedby={messageId}
        errorLabel="Not published"
        onClick={async () => {
          setMessage("");
          await request.maybeExecute();
          // Stands in for the request failing.
          throw new Error("The server did not respond.");
        }}
        onActionError={() => {
          setMessage("Couldn’t publish. Check your connection and try again.");
        }}
      >
        Publish
      </Button>
      <p id={messageId} className="text-caption text-muted-foreground">
        {message}
      </p>
    </div>
  );
}
