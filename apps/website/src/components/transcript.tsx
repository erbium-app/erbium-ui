import { CodeBlock } from "@erbium/ui/blocks/code-block";
import { StreamingResponse } from "@erbium/ui/blocks/streaming-response";
import type { ResponseStatus } from "@erbium/ui/blocks/streaming-response";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import type { TraceStatus } from "@erbium/ui/blocks/trace";
import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Icon } from "@erbium/ui/components/icon";
import { Message, MessageContent } from "@erbium/ui/components/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
import type { UIMessage } from "@tanstack/ai-react";
import { Schema } from "effect";
import { useState } from "react";
import type { ComponentProps, ReactNode, Ref } from "react";

type Part = UIMessage["parts"][number];

type ThinkingPart = Extract<Part, { type: "thinking" }>;

type ToolCallPart = Extract<Part, { type: "tool-call" }>;

type ToolResultPart = Extract<Part, { type: "tool-result" }>;

/** A prompt, on the reader's side of the transcript. */
export const PromptTurn = ({ children }: { children: string }) => (
  <Message align="end">
    <MessageContent>
      <Bubble variant="muted">
        <BubbleContent className="whitespace-pre-wrap">
          {children}
        </BubbleContent>
      </Bubble>
    </MessageContent>
  </Message>
);

const ThinkingStep = ({
  part,
  running,
}: {
  part: ThinkingPart;
  running: boolean;
}) => {
  // Open while the agent thinks, unless the reader closes it; then it stays as they left it.
  const [open, setOpen] = useState<boolean>();

  return (
    <TraceCollapsible open={open ?? running} onOpenChange={setOpen}>
      <TraceCollapsibleTrigger>
        <TraceLine status={running ? "streaming" : "complete"}>
          <TraceIcon>
            <Icon name="sparkles" />
          </TraceIcon>
          <TraceTitle>{running ? "Thinking" : "Thought"}</TraceTitle>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="whitespace-pre-wrap">
        {part.content}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
};

const isPathInput = Schema.is(Schema.Struct({ path: Schema.String }));
const isFileOutput = Schema.is(Schema.Struct({ content: Schema.String }));

const isListOutput = Schema.is(
  Schema.Struct({ paths: Schema.Array(Schema.String) })
);

interface ToolView {
  icon: ComponentProps<typeof Icon>["name"];
  title: string;
  description?: string;
  output?: ReactNode;
}

/** A tool call as `describeTool` reads it. The agent's tools are not typed on the client. */
interface ToolCall {
  name: string;
  input?: unknown;
  output?: unknown;
}

/** How a call to one of the agent's tools reads in the transcript. */
const describeTool = (
  { name, input, output }: ToolCall,
  running: boolean,
  failed: boolean
): ToolView => {
  if (name === "list_files") {
    const paths = isListOutput(output) ? output.paths : undefined;

    return {
      description:
        paths === undefined ? undefined : `${String(paths.length)} files`,
      icon: "folder-search",
      output:
        paths === undefined ? undefined : (
          <CodeBlock code={paths.join("\n")} language="text" />
        ),
      title: running ? "Listing files" : "Listed files",
    };
  }

  if (name === "read_file") {
    const path = isPathInput(input) ? input.path : "a file";
    let title = `Read ${path}`;

    if (running) {
      title = `Reading ${path}`;
    } else if (failed) {
      title = `Couldn't read ${path}`;
    }

    return {
      icon: "file-search",
      output: isFileOutput(output) ? (
        <CodeBlock code={output.content} language="ts" />
      ) : undefined,
      title,
    };
  }

  return {
    icon: "code",
    output:
      output === undefined ? undefined : (
        <CodeBlock code={JSON.stringify(output, null, 2)} language="json" />
      ),
    title: running ? `Running ${name}` : `Ran ${name}`,
  };
};

const ToolStep = ({
  call,
  result,
  live,
}: {
  call: ToolCallPart;
  result?: ToolResultPart;
  live: boolean;
}) => {
  const failed = call.state === "error" || result?.state === "error";
  const settled = failed || call.state === "complete" || result !== undefined;
  const running = live && !settled;
  const view = describeTool(call, running, failed);

  // The call's own state while the run is live. A stopped run leaves calls unfinished, so they
  // settle with it.
  let lineStatus: TraceStatus = running ? call.state : "complete";

  if (failed) {
    lineStatus = "error";
  }

  const line = (
    <TraceLine status={lineStatus}>
      <TraceIcon>
        <Icon name={view.icon} />
      </TraceIcon>
      <TraceTitle>{view.title}</TraceTitle>
      {view.description === undefined ? null : (
        <TraceDescription>{view.description}</TraceDescription>
      )}
    </TraceLine>
  );

  const detail = failed ? result?.error : view.output;

  if (detail === undefined) {
    return line;
  }

  return (
    <TraceCollapsible>
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent>{detail}</TraceCollapsibleContent>
    </TraceCollapsible>
  );
};

interface Step {
  key: string;
  part: ThinkingPart | ToolCallPart;
}

/**
 * A run of steps or one answer. Keys come from each part's place in the reply, which only grows
 * at the end, or from a tool call's id.
 */
type Segment =
  | { key: string; kind: "steps"; steps: Step[] }
  | { key: string; kind: "text"; content: string };

/** Consecutive thinking and tool calls share one trace; text between them breaks it. */
const segmentsOf = (parts: readonly Part[]) => {
  const segments: Segment[] = [];

  for (const [position, part] of parts.entries()) {
    const last = segments.at(-1);

    if (part.type === "text") {
      if (part.content.trim() !== "") {
        segments.push({
          content: part.content,
          key: `text-${String(position)}`,
          kind: "text",
        });
      }
    } else if (part.type === "thinking" || part.type === "tool-call") {
      const step = {
        key:
          part.type === "tool-call" ? part.id : `thinking-${String(position)}`,
        part,
      };

      if (last?.kind === "steps") {
        last.steps.push(step);
      } else {
        segments.push({
          key: `steps-${String(position)}`,
          kind: "steps",
          steps: [step],
        });
      }
    }
  }

  return segments;
};

/**
 * The agent's reply: its thinking and tool calls as a trace, and its answer as Markdown, in the
 * order they arrived. A step shows as running only while the reply is.
 */
export const ReplyTurn = ({
  parts,
  status = "ready",
  error,
}: {
  parts: readonly Part[];
  status?: ResponseStatus;
  error?: ReactNode;
}) => {
  const live = status === "submitted" || status === "streaming";
  const segments = segmentsOf(parts);

  const results = new Map(
    parts.flatMap((part) =>
      part.type === "tool-result" ? [[part.toolCallId, part] as const] : []
    )
  );

  const lastStep = segments.at(-1)?.kind === "steps" ? parts.at(-1) : undefined;

  return (
    <Message>
      <MessageContent className="gap-group">
        {segments.map((segment) => {
          const isLast = segment === segments.at(-1);

          if (segment.kind === "text") {
            return (
              <StreamingResponse
                key={segment.key}
                text={segment.content}
                status={isLast ? status : "ready"}
              />
            );
          }

          return (
            <Trace key={segment.key}>
              {segment.steps.map(({ key, part }) =>
                part.type === "thinking" ? (
                  <ThinkingStep
                    key={key}
                    part={part}
                    running={live && part === lastStep}
                  />
                ) : (
                  <ToolStep
                    key={key}
                    call={part}
                    result={results.get(part.id)}
                    live={live}
                  />
                )
              )}
            </Trace>
          );
        })}
        {segments.length === 0 && live ? (
          <StreamingResponse status={status} />
        ) : null}
        {status === "error" ? (
          <StreamingResponse status="error" error={error} />
        ) : null}
      </MessageContent>
    </Message>
  );
};

export interface TranscriptItem {
  id: string;
  /** Prompts anchor a new turn near the top of the viewport, with the reply growing below. */
  anchor: boolean;
  content: ReactNode;
  /** The element id an outline jumps to. */
  targetId?: string;
}

interface TranscriptProps {
  items: readonly TranscriptItem[];
  viewportRef?: Ref<HTMLDivElement>;
  /** Overlays positioned over the transcript, such as an outline on its start edge. */
  children?: ReactNode;
}

/**
 * The scrolling conversation. A saved chat opens at its last prompt, a new prompt starts near
 * the top, and a streaming reply never pulls a reader who has scrolled away.
 */
export const Transcript = ({
  items,
  viewportRef,
  children,
}: TranscriptProps) => (
  <MessageScrollerProvider defaultScrollPosition="last-anchor">
    <MessageScroller className="@container flex-1">
      <MessageScrollerViewport ref={viewportRef} aria-label="Chat transcript">
        <MessageScrollerContent className="mx-auto w-full max-w-3xl p-6">
          {items.map((item) => (
            <MessageScrollerItem
              key={item.id}
              id={item.targetId}
              className={
                item.targetId === undefined ? undefined : "scroll-mt-6"
              }
              messageId={item.id}
              scrollAnchor={item.anchor}
            >
              {item.content}
            </MessageScrollerItem>
          ))}
        </MessageScrollerContent>
      </MessageScrollerViewport>
      {children}
      <MessageScrollerButton />
    </MessageScroller>
  </MessageScrollerProvider>
);
