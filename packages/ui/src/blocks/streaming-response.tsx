import type { SessionItem, SessionView } from "@erbium-ui/react/session";
import {
  isRemoteUrl,
  isResponsePending,
} from "@erbium-ui/react/streaming-response";
import type { ThemeOptions } from "@pierre/highlights";
import type { MarkdownProps } from "@pierre/words/react";
import {
  createContext,
  lazy,
  Suspense,
  use,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import type { ComponentProps, ReactNode } from "react";

import { Matrix } from "#blocks/matrix";
import { settledClassName } from "#classes/settled";
import { Alert, AlertDescription } from "#components/alert";
import { Marker, MarkerContent, MarkerIcon } from "#components/marker";
import { useCopyToClipboard } from "#hooks/use-copy-to-clipboard";
import {
  responseCopyButtons,
  responseElementHooks,
  showCopyStatus,
} from "#lib/streaming-response-markup";
import { cn } from "#lib/utils";

type ResponseUrlTransform = NonNullable<MarkdownProps["urlTransform"]>;

// A remote image is requested as soon as it renders, so a prompt-injected model could send data
// away in its URL. Links stay, since they load only when someone follows them.
const blockRemoteImages: ResponseUrlTransform = (url, key) =>
  key === "src" && isRemoteUrl(url) ? null : url;

const copyAnnouncements = {
  copied: "Copied to clipboard.",
  error: "Unable to copy. Please try again.",
  idle: "",
};

const ResponseSource = ({ children, className }: MarkdownProps) => (
  <div
    data-slot="streaming-response-content"
    className={cn(className, "whitespace-pre-wrap")}
  >
    {children}
  </div>
);

// Words and Highlights compile WebAssembly at import, so they load with the first response.
const loadMarkdown = async () => {
  try {
    const [words, { createHighlightsPlugin }, light, dark] = await Promise.all([
      import("@pierre/words/react"),
      import("@pierre/words/highlights"),
      import("@pierre/highlights/themes/vitesse-light"),
      import("@pierre/highlights/themes/vitesse-dark"),
    ]);

    // The same themes and color properties as `CodeBlock`.
    const themes = {
      themes: { dark: dark.default, light: light.default },
    } satisfies ThemeOptions;

    const code = createHighlightsPlugin({ ...themes, defaultColor: false });

    const ResponseMarkdown = ({
      components,
      plugins,
      urlTransform = blockRemoteImages,
      ...props
    }: MarkdownProps) => (
      <words.Markdown
        lineNumbers={false}
        {...props}
        // The element hooks draw the code block's header and copy button.
        controls={false}
        components={components}
        plugins={{ code, ...plugins }}
        // Unsafe schemes such as `javascript:` are removed before any app policy sees the URL.
        urlTransform={(url, key) => {
          const safe = words.defaultUrlTransform(url);

          return safe === undefined ? null : urlTransform(safe, key);
        }}
      />
    );

    return { default: ResponseMarkdown };
  } catch {
    // Where WebAssembly is unavailable or blocked, the source stays readable as text.
    return { default: ResponseSource };
  }
};

const LazyMarkdown = lazy(loadMarkdown);

/** Loads the Markdown renderer before the first response, for example when a chat opens. */
const preloadStreamingResponse = async () => {
  await loadMarkdown();
};

interface StreamingResponseState {
  row?: SessionItem | undefined;
  text: string;
  view?: SessionView | undefined;
}

const StreamingResponseContext = createContext<StreamingResponseState | null>(
  null
);

/** The text, row and view of the surrounding `StreamingResponse`. */
const useStreamingResponse = () => {
  const context = use(StreamingResponseContext);

  if (!context) {
    throw new Error(
      "Streaming response parts must be inside StreamingResponse."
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

const responseActionsBusy = (
  view: SessionView | undefined,
  row: SessionItem | undefined
) => {
  if (!view || !isCurrentRow(view, row)) {
    return false;
  }

  const waiting =
    view.state === "waitingForPerson" || view.state === "waitingForChildren";

  return (
    isCurrentActive(view, row) ||
    isRowLive(row) ||
    waiting ||
    view.end?.uncertain === true
  );
};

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
): ReactNode => {
  if (!view || !isCurrentRow(view, row)) {
    return undefined;
  }

  const { end } = view;

  if (end?.uncertain === true) {
    const summary = end.summary.trim();

    return (
      <>
        <span>Outcome unknown</span>
        {summary === "" ? null : <span>{summary}</span>}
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

type StreamingResponseProps = Omit<ComponentProps<"div">, "children"> &
  StreamingResponseSource & {
    children?: ReactNode;
  };

/**
 * One response from a model. Give it a `row` and the session `view`, or plain `text` for saved
 * Markdown. Without children it shows the waiting state, the Markdown and the outcome; pass parts
 * to arrange them or add actions.
 */
const StreamingResponse = ({
  row,
  view,
  text,
  children,
  className,
  ...props
}: StreamingResponseProps) => {
  const shownText = text ?? responseText(row);

  const context = useMemo(
    () => ({ text: shownText, row, view }),
    [row, shownText, view]
  );

  return (
    <StreamingResponseContext value={context}>
      <div
        {...props}
        data-slot="streaming-response"
        data-state={view?.state}
        data-status={row?.status}
        className={cn("flex w-full min-w-0 flex-col gap-related", className)}
      >
        {children ?? (
          <>
            <StreamingResponsePending />
            <StreamingResponseContent />
            <StreamingResponseError />
          </>
        )}
      </div>
    </StreamingResponseContext>
  );
};

type StreamingResponseContentProps = Omit<
  MarkdownProps,
  "caret" | "children" | "controls" | "isAnimating" | "mode"
> & {
  /** The shape of the caret that marks where text is arriving. */
  caret?: MarkdownProps["caret"] | false;
};

/**
 * The response's Markdown, rendered by Pierre's `Markdown`, whose props it takes. Code blocks,
 * tables, task lists, callouts and rules look like Erbium's components. Define `islands`
 * outside render: a new object formats the whole response again.
 */
const StreamingResponseContent = ({
  animated = true,
  caret = "block",
  className,
  components,
  onClick,
  ...props
}: StreamingResponseContentProps) => {
  const { row, text, view } = useStreamingResponse();
  const clipboard = useCopyToClipboard();
  // A position rather than an element, which Pierre may replace.
  const copied = useRef<{ content: Element; index: number } | null>(null);

  // Pierre resets the button's markup as text arrives, so its state is written after every
  // render, once Pierre has updated the HTML.
  useLayoutEffect(() => {
    if (copied.current) {
      const { content, index } = copied.current;
      showCopyStatus(responseCopyButtons(content)[index], clipboard.status);
    }
  });

  // Code block copy buttons are part of the Markdown's HTML, so one handler serves them all.
  const handleClick: NonNullable<MarkdownProps["onClick"]> = (event) => {
    onClick?.(event);

    const target = event.target instanceof Element ? event.target : null;
    const button = target?.closest("[data-response-copy]");

    const source = button
      ?.closest('[data-markdown="code-block"]')
      ?.querySelector("pre code");

    if (event.defaultPrevented || !button || !source) {
      return;
    }

    const content = event.currentTarget;
    const buttons = responseCopyButtons(content);

    if (copied.current) {
      showCopyStatus(
        responseCopyButtons(copied.current.content)[copied.current.index],
        "idle"
      );
    }

    copied.current = { content, index: buttons.indexOf(button) };
    void clipboard.copyToClipboard(source.textContent ?? "");
  };

  if (text === "") {
    return null;
  }

  const contentClassName = cn("typeset", className);
  const active = isCurrentActive(view, row);
  const animatedText = active && animated !== false;

  return (
    <>
      <Suspense
        fallback={
          <ResponseSource className={contentClassName}>{text}</ResponseSource>
        }
      >
        <LazyMarkdown
          {...props}
          animated={animatedText}
          aria-busy={active || undefined}
          caret={caret === false ? undefined : caret}
          className={contentClassName}
          components={{ ...responseElementHooks, ...components }}
          data-slot="streaming-response-content"
          isAnimating={active}
          onClick={handleClick}
        >
          {text}
        </LazyMarkdown>
      </Suspense>
      {clipboard.status === "idle" ? null : (
        <output className="sr-only" aria-live="polite" aria-atomic="true">
          <span key={clipboard.revision}>
            {copyAnnouncements[clipboard.status]}
          </span>
        </output>
      )}
    </>
  );
};

const defaultIndicator = <Matrix />;

type StreamingResponsePendingProps = ComponentProps<typeof Marker> & {
  /**
   * The mark before the text, such as a `Matrix` with another motion.
   * @default <Matrix />
   */
  indicator?: ReactNode;
  /** The session view, for a pending marker rendered before the first row. */
  view?: SessionView | undefined;
  /** The row of the response, when not read from the surrounding root. */
  row?: SessionItem | undefined;
};

/** Shown while a request is in flight, the turn waits or a row is unfinished. */
const StreamingResponsePending = ({
  children,
  indicator = defaultIndicator,
  row: rowProp,
  view: viewProp,
  ...props
}: StreamingResponsePendingProps) => {
  const context = use(StreamingResponseContext);

  if (context === null && viewProp === undefined) {
    throw new Error(
      "Streaming response parts must be inside StreamingResponse."
    );
  }

  const view = viewProp ?? context?.view;
  const row = rowProp ?? context?.row;

  if (!view) {
    return null;
  }

  const state = pendingState(view, row);
  const { waitingChildren, waitingPerson, working } = state;

  if (!(working || waitingPerson || waitingChildren || state.incomplete)) {
    return null;
  }

  const label = children ?? pendingLabel(state);
  const live = working || waitingPerson || waitingChildren;

  return (
    <Marker
      render={live ? <output /> : undefined}
      {...props}
      aria-live={live ? "polite" : undefined}
      data-slot="streaming-response-pending"
      data-state={view.state}
    >
      {working ? <MarkerIcon>{indicator}</MarkerIcon> : null}
      <MarkerContent className={working ? "shimmer" : undefined}>
        {label}
      </MarkerContent>
    </Marker>
  );
};

/** Shown when the turn failed, stopped or ended with an uncertain outcome. */
const StreamingResponseError = ({
  children,
  ...props
}: Omit<ComponentProps<typeof Alert>, "variant">) => {
  const { row, view } = useStreamingResponse();
  const terminal = terminalContent(view, row);

  if (terminal === undefined) {
    return null;
  }

  return (
    <Alert {...props} variant="error" data-slot="streaming-response-error">
      <AlertDescription>
        {children ?? terminal ?? "The response failed."}
      </AlertDescription>
    </Alert>
  );
};

/**
 * Controls for a finished response, such as copy and retry. While text can arrive the row holds
 * its place, invisible and out of reach, so nothing moves when the response ends.
 */
const StreamingResponseActions = ({
  className,
  ...props
}: ComponentProps<"div">) => {
  const { row, view } = useStreamingResponse();

  const busy = responseActionsBusy(view, row);

  return (
    <div
      {...props}
      data-slot="streaming-response-actions"
      data-busy={busy || undefined}
      inert={busy}
      className={cn("flex items-center gap-tight", settledClassName, className)}
    />
  );
};

export {
  StreamingResponse,
  StreamingResponseContent,
  StreamingResponsePending,
  StreamingResponseError,
  StreamingResponseActions,
  useStreamingResponse,
  preloadStreamingResponse,
};

export type {
  StreamingResponseProps,
  StreamingResponseContentProps,
  StreamingResponsePendingProps,
  StreamingResponseState,
};

export type { ReactiveIslands as StreamingResponseIslands } from "@pierre/words/react";
