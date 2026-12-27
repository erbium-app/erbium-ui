import { isResponseBusy } from "@erbium-ui/react/streaming-response";
import {
  StreamingResponse,
  StreamingResponsePending,
} from "@erbium/ui/blocks/streaming-response";
import { Button } from "@erbium/ui/components/button";
import { useCallback, useEffect } from "react";

import { useSimulatedReply } from "#streaming";

const reply = `## Retry with backoff

Retry only requests that are **safe to repeat**, and wait longer after each failure:

\`\`\`ts
const retry = async <T>(request: () => Promise<T>, attempts = 3): Promise<T> => {
  try {
    return await request();
  } catch (error) {
    if (attempts <= 1) throw error;
    await new Promise((resolve) => setTimeout(resolve, 2 ** (4 - attempts) * 250));
    return retry(request, attempts - 1);
  }
};
\`\`\`

| Attempt | Wait before it |
| ------: | -------------: |
|       1 |           none |
|       2 |         500 ms |
|       3 |       1,000 ms |

Add random *jitter* when many clients can fail at once.
`;

export default function StreamingResponseExample() {
  const { start, view, row, stop } = useSimulatedReply();
  const busy = isResponseBusy(view);

  const ask = useCallback(() => {
    start(reply);
  }, [start]);

  useEffect(() => {
    ask();
  }, [ask]);

  return (
    <div className="grid w-full max-w-xl gap-group">
      <Button
        className="justify-self-start"
        variant="outline"
        size="sm"
        onClick={busy ? stop : ask}
      >
        {busy ? "Stop" : "Replay"}
      </Button>
      {row ? (
        <StreamingResponse view={view} row={row} />
      ) : (
        <StreamingResponsePending view={view} />
      )}
    </div>
  );
}
