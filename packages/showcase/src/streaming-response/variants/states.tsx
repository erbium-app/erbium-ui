import { StreamingResponse } from "@erbium/ui/blocks/streaming-response";
import type {
  ConnectionStatus,
  SessionStatus,
  SessionStructuredError,
} from "@erbium/ui/blocks/streaming-response";

interface ShownState {
  connection?: ConnectionStatus;
  error?: SessionStructuredError;
  label: string;
  status: SessionStatus;
  text: string;
}

// Each state is one OpenCode `session.status` (plus connection) an app can receive.
const states: readonly ShownState[] = [
  {
    label: "idle",
    status: { type: "idle" },
    text: "The configuration is valid.",
  },
  { label: "busy, waiting", status: { type: "busy" }, text: "" },
  {
    label: "busy, streaming",
    status: { type: "busy" },
    text: "Reading the **configuration",
  },
  {
    label: "retry",
    status: {
      attempt: 2,
      message: "Provider overloaded",
      next: 1_760_000_001_000,
      type: "retry",
    },
    text: "",
  },
  {
    connection: "reconnecting",
    label: "reconnecting",
    status: { type: "busy" },
    text: "The first two files are valid, and",
  },
  {
    error: {
      message: "The connection closed before the reply finished.",
      type: "ProviderError",
    },
    label: "error",
    status: { type: "idle" },
    text: "The first two files are valid, and",
  },
];

export default function StreamingResponseStatesExample() {
  return (
    <dl className="grid w-full max-w-md gap-section">
      {states.map(({ connection, error, label, status, text }) => (
        <div key={label} className="grid gap-related">
          <dt className="font-mono text-metadata text-muted-foreground">
            {label}
          </dt>
          <dd>
            <StreamingResponse
              connection={connection}
              error={error}
              status={status}
              text={text}
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}
