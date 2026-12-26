/* oxlint-disable anti-slop/require-readable-spacing -- small switches over OpenCode tool state statuses. */
import { isResponseBusy } from "@erbium-ui/react/streaming-response";
import type {
  SessionMessageAssistant,
  SessionMessageAssistantTool,
  SessionMessageToolStateStatus,
} from "@erbium-ui/react/streaming-response";
import { CodeBlock } from "@erbium/ui/blocks/code-block";
import { Matrix } from "@erbium/ui/blocks/matrix";
import { StreamingResponse } from "@erbium/ui/blocks/streaming-response";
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
import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Button } from "@erbium/ui/components/button";
import { Message, MessageContent } from "@erbium/ui/components/message";
import { useCallback, useEffect, useState } from "react";

import { useSimulatedReply } from "#streaming";

const thought =
  "CI installs with a frozen lockfile, so it stops when package.json and the lockfile disagree. Check the last commit, then reproduce the install.";

// Tool calls as an OpenCode assistant message records them, each with its own state.
const tools = [
  {
    input: { command: "pnpm --version" },
    name: "shell",
    output: "10.18.0",
  },
  {
    input: { command: "git diff --stat HEAD~1" },
    name: "shell",
    output: " package.json | 2 +-\n 1 file changed",
  },
  {
    error: "ERR_PNPM_OUTDATED_LOCKFILE  pnpm-lock.yaml is not up to date",
    input: { command: "pnpm install --frozen-lockfile" },
    name: "shell",
  },
] as const;

const answer = `The last commit changed package.json without the lockfile. Run pnpm install and commit pnpm-lock.yaml.`;

const assistantOf = (messages: readonly { type: string }[]) =>
  messages.findLast(
    (message): message is SessionMessageAssistant =>
      message.type === "assistant"
  );

const titleOf = (tool: SessionMessageAssistantTool) => {
  switch (tool.state.status) {
    case "streaming": {
      return `Preparing ${tool.name}`;
    }
    case "running": {
      return `Running ${tool.name}`;
    }
    case "completed": {
      return `Ran ${tool.name}`;
    }
    case "error": {
      return `Failed to run ${tool.name}`;
    }
    default: {
      return `Failed to run ${tool.name}`;
    }
  }
};

const detailOf = (tool: SessionMessageAssistantTool) => {
  switch (tool.state.status) {
    case "streaming": {
      return tool.state.input;
    }
    case "running": {
      return JSON.stringify(tool.state.metadata);
    }
    case "completed": {
      return tool.state.content
        .flatMap((item) => (item.type === "text" ? [item.text] : []))
        .join("\n");
    }
    case "error": {
      return tool.state.error.message;
    }
    default: {
      return "";
    }
  }
};

const ToolIndicator = ({
  status,
}: {
  status: SessionMessageToolStateStatus;
}) => {
  if (status === "streaming") {
    return (
      <TraceIcon>
        <Matrix motion="scan" />
      </TraceIcon>
    );
  }

  if (status === "running") {
    return (
      <TraceIcon>
        <Matrix motion="columns" />
      </TraceIcon>
    );
  }

  return null;
};

const ToolRow = ({ tool }: { tool: SessionMessageAssistantTool }) => {
  const { status } = tool.state;

  return (
    <TraceCollapsible disabled={status === "streaming" || status === "running"}>
      <TraceCollapsibleTrigger>
        <TraceLine status={status}>
          <ToolIndicator status={status} />
          <TraceTitle>{titleOf(tool)}</TraceTitle>
          {tool.state.status === "running" ? (
            <TraceDescription>
              {JSON.stringify(tool.state.metadata)}
            </TraceDescription>
          ) : null}
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        <CodeBlock code={detailOf(tool)} language="text" wrap />
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
};

export default function TraceOverviewExample() {
  const { start, state, status, stop } = useSimulatedReply();
  const [open, setOpen] = useState<boolean>();
  const running = isResponseBusy(status);
  const assistant = assistantOf(state.messages);

  const reasoning = assistant?.content.find(
    (part) => part.type === "reasoning"
  );

  const toolParts =
    assistant?.content.filter(
      (part): part is SessionMessageAssistantTool => part.type === "tool"
    ) ?? [];

  const text =
    assistant?.content
      .flatMap((part) => (part.type === "text" ? [part.text] : []))
      .join("") ?? "";

  const ask = useCallback(() => {
    void start(answer, { delay: 400, interval: 20, reasoning: thought, tools });
  }, [start]);

  useEffect(() => {
    ask();
  }, [ask]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-group">
      <Message align="end">
        <MessageContent>
          <Bubble align="end">
            <BubbleContent>Why does pnpm install fail in CI?</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent className="gap-group">
          <Trace>
            {reasoning ? (
              <TraceCollapsible
                open={open ?? reasoning.time?.completed === undefined}
                onOpenChange={setOpen}
              >
                <TraceCollapsibleTrigger>
                  <TraceLine
                    status={
                      reasoning.time?.completed === undefined
                        ? "streaming"
                        : "completed"
                    }
                  >
                    {reasoning.time?.completed === undefined ? (
                      <TraceIcon>
                        <Matrix motion="spiral" />
                      </TraceIcon>
                    ) : null}
                    <TraceTitle>
                      {reasoning.time?.completed === undefined
                        ? "Thinking"
                        : "Thought"}
                    </TraceTitle>
                  </TraceLine>
                </TraceCollapsibleTrigger>
                <TraceCollapsibleContent>
                  {reasoning.text}
                </TraceCollapsibleContent>
              </TraceCollapsible>
            ) : null}
            {toolParts.map((tool) => (
              <ToolRow key={tool.id} tool={tool} />
            ))}
          </Trace>
          {assistant === undefined ? null : (
            <StreamingResponse status={status} text={text} />
          )}
        </MessageContent>
      </Message>
      {running ? (
        <Button
          className="self-start"
          variant="outline"
          size="sm"
          onClick={stop}
        >
          Stop
        </Button>
      ) : (
        <Button
          className="self-start"
          variant="outline"
          size="sm"
          onClick={ask}
        >
          Replay
        </Button>
      )}
    </div>
  );
}
