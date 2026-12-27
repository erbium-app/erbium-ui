import type { SessionItem, SessionView } from "@erbium-ui/react-native/session";
import { isResponsePending } from "@erbium-ui/react-native/streaming-response";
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
  row?: SessionItem | undefined;
  text: string;
  view?: SessionView | undefined;
}

const StreamingResponseContext =
  React.createContext<StreamingResponseState | null>(null);

/** The text, row and view of the surrounding `StreamingResponse`. */
const useStreamingResponse = () => {
  const context = React.useContext(StreamingResponseContext);

  if (context === null) {
    throw new Error(
      "Streaming response parts must be inside <StreamingResponse>."
    );
  }

  return context;
};

const responseText = (row: SessionItem | undefined) =>
  row?.item?._tag === "Text" ? row.item.text : (row?.preview?.text ?? "");

const isCurrentRow = (view: SessionView, row: SessionItem | undefined) =>
  row === undefined || view.turn?.attemptId === row.attemptId;

const isRowLive = (row: SessionItem | undefined) =>
  row === undefined || row.status === "running" || row.status === "streaming";

const isCurrentActive = (
  view: SessionView | undefined,
  row: SessionItem | undefined
) =>
  view !== undefined &&
  isCurrentRow(view, row) &&
  isRowLive(row) &&
  view.state === "working";

const terminalContent = (
  view: SessionView | undefined,
  row: SessionItem | undefined
): React.ReactNode => {
  if (!view || !isCurrentRow(view, row)) {
    return undefined;
  }

  const { end } = view;

  if (end?.uncertain === true) {
    const summary = end.summary.trim();

    return (
      <>
        <Box>Outcome unknown</Box>
        {summary === "" ? null : <Box>{summary}</Box>}
      </>
    );
  }

  if (
    end?.outcome === "failed" ||
    end?.outcome === "stopped" ||
    view.state === "failed" ||
    view.state === "stopped"
  ) {
    const failed =
      end?.outcome === "failed" ||
      (end === undefined && view.state === "failed");

    const summary = end?.summary.trim() ?? "";

    if (summary !== "") {
      return summary;
    }

    return failed ? "The response failed." : "Stopped";
  }

  return undefined;
};

type StreamingResponsePendingProps = MarkerProps & {
  /** The session view, for a pending marker rendered before the first row. */
  view?: SessionView | undefined;
  /** The row of the response, when not read from the surrounding root. */
  row?: SessionItem | undefined;
};

const pendingState = (view: SessionView, row: SessionItem | undefined) => {
  const current = isCurrentRow(view, row);

  return {
    incomplete: row?.status === "incomplete",
    waitingChildren: current && view.state === "waitingForChildren",
    waitingPerson: current && view.state === "waitingForPerson",
    working: current && isResponsePending(view, row),
  };
};

const pendingLabel = ({
  waitingChildren,
  waitingPerson,
  working,
}: ReturnType<typeof pendingState>) => {
  if (working) {
    return "Working";
  }

  if (waitingPerson) {
    return "Needs an answer";
  }

  return waitingChildren ? "Waiting for children" : "Incomplete";
};

/** Shown while a request is in flight, the turn waits or a row is unfinished. */
const StreamingResponsePending = ({
  children,
  row: rowProp,
  view: viewProp,
  ...props
}: StreamingResponsePendingProps) => {
  const context = React.useContext(StreamingResponseContext);

  if (context === null && viewProp === undefined) {
    throw new Error(
      "Streaming response parts must be inside <StreamingResponse>."
    );
  }

  const view = viewProp ?? context?.view;
  const row = rowProp ?? context?.row;

  if (view === undefined) {
    return null;
  }

  const state = pendingState(view, row);
  const { waitingChildren, waitingPerson, working } = state;

  if (!(working || waitingPerson || waitingChildren || state.incomplete)) {
    return null;
  }

  const label = children ?? pendingLabel(state);
  const live = working || waitingPerson || waitingChildren;

  const marker = (
    <Marker
      accessibilityLiveRegion={live ? "polite" : "none"}
      role={live ? "status" : undefined}
      {...props}
    >
      <MarkerContent>{label}</MarkerContent>
    </Marker>
  );

  return working ? <Pulse>{marker}</Pulse> : marker;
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
  const { row, text, view } = useStreamingResponse();
  const active = isCurrentActive(view, row);

  return text === "" ? null : (
    <Box
      aria-busy={active}
      {...props}
      className={cn("w-full gap-4 text-body", className)}
    >
      <Markdown
        onCopyCode={onCopyCode}
        onLinkPress={onLinkPress}
        streaming={active}
        urlTransform={urlTransform}
      >
        {text}
      </Markdown>
    </Box>
  );
};

/** Shown when the turn failed, stopped or ended with an uncertain outcome. */
const StreamingResponseError = ({
  children,
  ...props
}: Omit<AlertProps, "variant">) => {
  const { row, view } = useStreamingResponse();
  const terminal = terminalContent(view, row);

  return terminal === undefined ? null : (
    <Alert {...props} variant="error">
      <AlertDescription className="text-error-soft-foreground">
        {children ?? terminal ?? "The response failed."}
      </AlertDescription>
    </Alert>
  );
};

type StreamingResponseSource =
  | {
      row: SessionItem;
      view: SessionView;
      text?: never;
    }
  | {
      text: string;
      row?: never;
      view?: never;
    };

type StreamingResponseProps = Omit<BoxProps, "children"> &
  StreamingResponseSource & {
    children?: React.ReactNode;
  };

/**
 * One response from a model. Give it a `row` and the session `view`, or plain `text` for saved
 * Markdown. Without children it shows the waiting state, the Markdown and the outcome; pass parts
 * to arrange them.
 */
const StreamingResponse = ({
  children,
  className,
  row,
  text,
  view,
  ...props
}: StreamingResponseProps) => {
  const shownText = text ?? responseText(row);

  const context = React.useMemo(
    () => ({ row, text: shownText, view }),
    [row, shownText, view]
  );

  return (
    <StreamingResponseContext.Provider value={context}>
      <Box
        {...props}
        data-state={view?.state}
        data-status={row?.status}
        className={cn("w-full gap-related", className)}
      >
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
  StreamingResponsePendingProps,
  StreamingResponseProps,
  StreamingResponseState,
};
