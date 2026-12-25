import {
  isResponseBusy,
  isResponsePending,
} from "@erbium-ui/react-native/streaming-response";
import type { ResponseStatus } from "@erbium-ui/react-native/streaming-response";
import * as React from "react";

import { Markdown } from "#components/markdown";
import type { MarkdownProps } from "#components/markdown";
import { Pulse } from "#components/pulse";
import { cn } from "#lib/utils";

import { Alert, AlertDescription } from "./alert";
import type { AlertProps } from "./alert";
import { Box } from "./box";
import type { BoxProps } from "./box";
import { Marker, MarkerContent } from "./marker";
import type { MarkerProps } from "./marker";

interface StreamingResponseState {
  error: React.ReactNode;
  status: ResponseStatus;
  text: string;
}

const StreamingResponseContext =
  React.createContext<StreamingResponseState | null>(null);

/** The text, status and error of the surrounding `StreamingResponse`. */
const useStreamingResponse = () => {
  const context = React.useContext(StreamingResponseContext);

  if (context === null) {
    throw new Error(
      "Streaming response parts must be inside <StreamingResponse>."
    );
  }

  return context;
};

/** Shown while a request is in flight and no text has arrived. */
const StreamingResponsePending = ({
  children = "Thinking…",
  ...props
}: MarkerProps) => {
  const { status, text } = useStreamingResponse();

  return isResponsePending(status, text) ? (
    <Pulse>
      <Marker accessibilityLiveRegion="polite" role="status" {...props}>
        <MarkerContent>{children}</MarkerContent>
      </Marker>
    </Pulse>
  ) : null;
};

type StreamingResponseContentProps = Omit<
  MarkdownProps,
  "children" | "streaming"
> &
  Omit<BoxProps, "children">;

/** The response's Markdown, drawn with the other components. */
const StreamingResponseContent = ({
  className,
  onCopyCode,
  onLinkPress,
  urlTransform,
  ...props
}: StreamingResponseContentProps) => {
  const { status, text } = useStreamingResponse();

  return text === "" ? null : (
    <Box
      aria-busy={isResponseBusy(status)}
      {...props}
      className={cn("w-full gap-4 text-body", className)}
    >
      <Markdown
        onCopyCode={onCopyCode}
        onLinkPress={onLinkPress}
        streaming={status === "streaming"}
        urlTransform={urlTransform}
      >
        {text}
      </Markdown>
    </Box>
  );
};

/** Shown when the request failed. It shows the response's `error` unless it has children. */
const StreamingResponseError = ({
  children,
  ...props
}: Omit<AlertProps, "variant">) => {
  const { error, status } = useStreamingResponse();

  return status === "error" ? (
    <Alert {...props} variant="error">
      <AlertDescription className="text-error-soft-foreground">
        {children ?? error ?? "The response failed."}
      </AlertDescription>
    </Alert>
  ) : null;
};

interface StreamingResponseProps extends BoxProps {
  /** What went wrong, shown when `status` is `error`. */
  error?: React.ReactNode;
  /** The status of TanStack AI's `useChat`. @default "ready" */
  status?: ResponseStatus | undefined;
  /** The Markdown received so far. Pass all of it on each update. */
  text?: string | undefined;
}

/**
 * One response from a model. Without children it shows the waiting state, the Markdown and the
 * error; pass parts to arrange them.
 */
const StreamingResponse = ({
  children,
  className,
  error,
  status = "ready",
  text = "",
  ...props
}: StreamingResponseProps) => {
  const context = React.useMemo(
    () => ({ error, status, text }),
    [error, status, text]
  );

  return (
    <StreamingResponseContext.Provider value={context}>
      <Box {...props} className={cn("w-full gap-related", className)}>
        {children ?? (
          <>
            <StreamingResponsePending />
            <StreamingResponseContent />
            <StreamingResponseError />
          </>
        )}
      </Box>
    </StreamingResponseContext.Provider>
  );
};

export {
  StreamingResponse,
  StreamingResponseContent,
  StreamingResponseError,
  StreamingResponsePending,
  useStreamingResponse,
};

export type {
  StreamingResponseContentProps,
  StreamingResponseProps,
  StreamingResponseState,
};

export type { ResponseStatus } from "@erbium-ui/react-native/streaming-response";
