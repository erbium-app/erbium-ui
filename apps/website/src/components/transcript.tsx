import { isResponseBusy } from "@erbium-ui/react/streaming-response";
import { CodeBlock } from "@erbium/ui/blocks/code-block";
import { Matrix } from "@erbium/ui/blocks/matrix";
import type { MatrixMotionName } from "@erbium/ui/blocks/matrix";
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
import { Message, MessageContent } from "@erbium/ui/components/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
import {
  TableOfContentsRoot,
  useEntriesSource,
} from "@erbium/ui/components/table-of-contents";
import type { TableOfContentsEntry } from "@erbium/ui/components/table-of-contents";
import { Schema } from "effect";
import { Fragment, useState } from "react";
import type { ReactNode } from "react";

import { ReadFileInput } from "@/chat/tools";
import type { AgentMessage } from "@/chat/tools";
import {
  PromptOutline,
  promptTarget,
  promptTitle,
} from "@/components/prompt-outline";

type Part = AgentMessage["parts"][number];

type ThinkingPart = Extract<Part, { type: "thinking" }>;

type ToolCallPart = Extract<Part, { type: "tool-call" }>;

type ToolResultPart = Extract<Part, { type: "tool-result" }>;

/** A prompt, on the reader's side of the transcript. */
const PromptTurn = ({ children }: { children: string }) => (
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
          {running ? (
            <TraceIcon>
              <Matrix motion="spiral" />
            </TraceIcon>
          ) : null}
          <TraceTitle>{running ? "Thinking" : "Thought"}</TraceTitle>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="whitespace-pre-wrap">
        {part.content}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
};

interface ToolView {
  /** The motion shown while the call runs. */
  motion: MatrixMotionName;
  title: string;
  description?: string;
  output?: ReactNode;
}

/*
 * TanStack AI 1.11 types a tool call's output from its definition but not its input:
 * `InferToolInput` reads `AI.toolSchema`'s result as plain JSON Schema. Read the input with the
 * definition's own schema until it does.
 */
const isReadFileInput = Schema.is(ReadFileInput);

/** How a call to one of the agent's tools reads in the transcript. */
const describeTool = (
  call: ToolCallPart,
  running: boolean,
  failed: boolean
): ToolView => {
  // A call holds its tool's output once it completes; a failed call holds the error instead.
  const done = call.state === "complete";

  if (call.name === "list_files") {
    const paths = done ? call.output?.paths : undefined;

    return {
      description:
        paths === undefined ? undefined : `${String(paths.length)} files`,
      output:
        paths === undefined ? undefined : (
          <CodeBlock code={paths.join("\n")} language="text" />
        ),
      motion: "radar",
      title: running ? "Listing files" : "Listed files",
    };
  }

  const path = isReadFileInput(call.input) ? call.input.path : "a file";
  const content = done ? call.output?.content : undefined;
  let title = `Read ${path}`;

  if (running) {
    title = `Reading ${path}`;
  } else if (failed) {
    title = `Couldn't read ${path}`;
  }

  return {
    motion: "scan",
    output:
      content === undefined ? undefined : (
        <CodeBlock code={content} language="ts" />
      ),
    title,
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
  const failed = call.state === "error";
  const running = live && !failed && call.state !== "complete";
  const view = describeTool(call, running, failed);

  // A stopped run leaves its unfinished calls in their last state, so they settle with it.
  const status: TraceStatus = live || failed ? call.state : "complete";

  const line = (
    <TraceLine status={status}>
      {running ? (
        <TraceIcon>
          <Matrix
            motion={call.state === "awaiting-input" ? "bubble" : view.motion}
          />
        </TraceIcon>
      ) : null}
      <TraceTitle>{view.title}</TraceTitle>
      {view.description === undefined ? null : (
        <TraceDescription>{view.description}</TraceDescription>
      )}
    </TraceLine>
  );

  // The result part carries a failed call's error as text.
  const detail = failed ? result?.error : view.output;

  // Always a collapsible, so the row stays mounted and its title can slide when it settles.
  return (
    <TraceCollapsible disabled={detail === undefined}>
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
const ReplyTurn = ({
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

  const last = segments.at(-1);
  const lastPart = parts.at(-1);

  const isOver = ({ part }: Step) =>
    part.type === "thinking"
      ? part !== lastPart
      : part.state === "complete" || part.state === "error";

  // Nothing is under way: no part has arrived, or every step is over and the next has not come.
  const waiting =
    live &&
    (last === undefined || (last.kind === "steps" && last.steps.every(isOver)));

  return (
    <Message>
      <MessageContent className="gap-group">
        {segments.map((segment) => {
          if (segment.kind === "text") {
            return (
              <StreamingResponse
                key={segment.key}
                text={segment.content}
                status={segment === last ? status : "ready"}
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
                    running={live && part === lastPart}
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
        {waiting ? <StreamingResponse status="submitted" /> : null}
        {status === "error" ? (
          <StreamingResponse status="error" error={error} />
        ) : null}
      </MessageContent>
    </Message>
  );
};

/** A prompt and the agent's messages that answer it: one run can add several. */
interface Turn {
  prompt: AgentMessage;
  replies: AgentMessage[];
}

const turnsOf = (messages: readonly AgentMessage[]) => {
  const turns: Turn[] = [];

  for (const message of messages) {
    if (message.role === "user") {
      turns.push({ prompt: message, replies: [] });
    } else if (message.role === "assistant") {
      turns.at(-1)?.replies.push(message);
    }
  }

  return turns;
};

const textOf = (message: AgentMessage) =>
  message.parts
    .flatMap((part) => (part.type === "text" ? [part.content] : []))
    .join("");

interface TranscriptTurnsProps {
  /** The chat's messages, as `useChat` gives them. */
  messages: readonly AgentMessage[];
  /** The chat's status, as `useChat` gives it. It belongs to the last reply. */
  status: ResponseStatus;
  error?: ReactNode;
  /**
   * Gives each prompt the id the outline links to. Turn it off where the chat may also be open
   * on the page, such as in a preview, so no id repeats.
   */
  targets?: boolean;
}

/**
 * Each prompt and its reply as rows of a `MessageScrollerContent`. Prompts are scroll anchors, so
 * a new turn starts near the top of the viewport.
 */
export const TranscriptTurns = ({
  messages,
  status,
  error,
  targets = true,
}: TranscriptTurnsProps) => {
  const turns = turnsOf(messages);

  return turns.map(({ prompt, replies }, index) => {
    const parts = replies.flatMap((reply) => reply.parts);

    // Earlier replies are done.
    const replyStatus = index === turns.length - 1 ? status : "ready";

    return (
      <Fragment key={prompt.id}>
        {/* Prompts anchor a new turn near the top, with the reply growing below. */}
        <MessageScrollerItem
          id={targets ? promptTarget(prompt.id) : undefined}
          className="scroll-mt-6"
          messageId={prompt.id}
          scrollAnchor
        >
          <PromptTurn>{textOf(prompt)}</PromptTurn>
        </MessageScrollerItem>
        {/*
         * Keyed by its prompt, so the waiting row and the reply that replaces it are
         * one row, however many messages the run adds.
         */}
        {parts.length > 0 || replyStatus !== "ready" ? (
          <MessageScrollerItem messageId={`${prompt.id}-reply`}>
            <ReplyTurn parts={parts} status={replyStatus} error={error} />
          </MessageScrollerItem>
        ) : null}
      </Fragment>
    );
  });
};

interface TranscriptProps {
  /** The chat's id, which keeps the reader's place in it apart from other chats'. */
  threadId: string;
  /** The chat's messages, as `useChat` gives them. */
  messages: readonly AgentMessage[];
  /** The chat's status, as `useChat` gives it. It belongs to the last reply. */
  status: ResponseStatus;
  error?: ReactNode;
}

/**
 * The scrolling conversation: each prompt and its reply, with an outline of the questions on its
 * start edge. A chat opens at its last prompt, or where the reader left it when they come back.
 * A new prompt starts near the top; once its reply fills the view, the view follows it while the
 * reader stays at the end. A reader who has scrolled away is never pulled back.
 */
export const Transcript = ({
  threadId,
  messages,
  status,
  error,
}: TranscriptProps) => {
  const turns = turnsOf(messages);

  const questions: TableOfContentsEntry[] = turns.map(({ prompt }) => ({
    id: promptTarget(prompt.id),
    title: promptTitle(textOf(prompt)),
  }));

  // Moving around a chat is not navigation, so it adds nothing to the browser's history.
  const source = useEntriesSource(questions, { history: "none" });

  return (
    <TableOfContentsRoot source={source}>
      <MessageScrollerProvider
        autoScroll
        defaultScrollPosition="last-anchor"
        scrollRestorationId={`transcript-${threadId}`}
      >
        <MessageScroller className="@container flex-1">
          <MessageScrollerViewport aria-label="Chat transcript">
            {/* Busy while a reply streams, so the log announces the finished row, not each token. */}
            <MessageScrollerContent
              aria-busy={isResponseBusy(status) || undefined}
              className="mx-auto w-full max-w-3xl p-6"
            >
              <TranscriptTurns
                messages={messages}
                status={status}
                error={error}
              />
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <PromptOutline />
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
    </TableOfContentsRoot>
  );
};
