import { isResponseBusy } from "@erbium-ui/react/streaming-response";
import { CopyButton } from "@erbium/ui/blocks/copy-button";
import {
  StreamingResponse,
  StreamingResponseActions,
  StreamingResponseContent,
  StreamingResponseError,
  StreamingResponsePending,
} from "@erbium/ui/blocks/streaming-response";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import { useCallback, useEffect } from "react";

import { useSimulatedReply } from "#streaming";

const reply = `A **stop** keeps the text that has arrived and finishes the response, so its
actions appear. Retry reads a new stream from the start.`;

export default function StreamingResponseActionsExample() {
  const { start, view, row, stop, text } = useSimulatedReply();
  const busy = isResponseBusy(view);

  const ask = useCallback(() => {
    start(reply, { interval: 80 });
  }, [start]);

  useEffect(() => {
    ask();
  }, [ask]);

  if (!row) {
    return (
      <StreamingResponsePending view={view}>
        Reading the docs…
      </StreamingResponsePending>
    );
  }

  return (
    <StreamingResponse className="max-w-md" view={view} row={row}>
      <StreamingResponsePending>Reading the docs…</StreamingResponsePending>
      <StreamingResponseContent />
      <StreamingResponseError />
      {busy ? (
        <Button
          className="self-start"
          variant="outline"
          size="sm"
          onClick={stop}
        >
          Stop
        </Button>
      ) : null}
      <StreamingResponseActions>
        <CopyButton value={text} aria-label="Copy response" />
        <Button
          variant="ghost"
          size="icon"
          aria-label="Retry"
          title="Retry"
          onClick={ask}
        >
          <Icon name="refresh-ccw" />
        </Button>
      </StreamingResponseActions>
    </StreamingResponse>
  );
}
