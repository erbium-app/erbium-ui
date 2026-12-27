import {
  StreamingResponse,
  StreamingResponsePending,
} from "@erbium/ui/blocks/streaming-response";

import { currentRow, responseStates } from "#scripted-session";

export default function StreamingResponseStatesExample() {
  return (
    <dl className="grid w-full max-w-md gap-section">
      {responseStates.map((view) => {
        const row = currentRow(view);

        const name = row ? view.state : "Before output";
        const label = view.end?.uncertain === true ? "Outcome unknown" : name;

        return (
          <div key={label} className="grid gap-related">
            <dt className="font-mono text-metadata text-muted-foreground">
              {label}
            </dt>
            <dd>
              {row ? (
                <StreamingResponse row={row} view={view} />
              ) : (
                <StreamingResponsePending view={view} />
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
