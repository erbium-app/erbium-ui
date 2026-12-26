/* oxlint-disable anti-slop/require-readable-spacing -- small switches over OpenCode tool state statuses. */
import { isResponseBusy } from "@erbium-ui/react/streaming-response";
import type {
  SessionMessageAssistantTool,
  SessionMessageToolStateStatus,
} from "@erbium-ui/react/streaming-response";
import { CodeBlock } from "@erbium/ui/blocks/code-block";
import { Matrix } from "@erbium/ui/blocks/matrix";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import { Button } from "@erbium/ui/components/button";
import { useCallback, useEffect } from "react";

import { useSimulatedReply } from "#streaming";

// Three calls in one OpenCode assistant message: completed, completed, and failed.
const calls = [
  { input: { command: "node --version" }, name: "shell", output: "v24.18.0" },
  { input: { command: "npm --version" }, name: "shell", output: "11.6.2" },
  {
    error: "command not found: pnpm",
    input: { command: "pnpm --version" },
    name: "shell",
  },
] as const;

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
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        <CodeBlock code={detailOf(tool)} language="text" wrap />
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
};

export default function TraceToolCallsExample() {
  const { start, state, status } = useSimulatedReply();
  const running = isResponseBusy(status);

  const assistant = state.messages.findLast(
    (message) => message.type === "assistant"
  );

  const toolParts =
    assistant?.type === "assistant"
      ? assistant.content.filter(
          (part): part is SessionMessageAssistantTool => part.type === "tool"
        )
      : [];

  const run = useCallback(() => {
    void start("", { delay: 400, interval: 120, tools: calls });
  }, [start]);

  useEffect(() => {
    run();
  }, [run]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-group">
      <Trace>
        {toolParts.map((tool) => (
          <ToolRow key={tool.id} tool={tool} />
        ))}
      </Trace>
      {running ? null : (
        <>
          <p className="text-caption">
            Node 24 and npm 11 are installed. pnpm is not.
          </p>
          <Button
            className="self-start"
            variant="outline"
            size="sm"
            onClick={run}
          >
            Replay
          </Button>
        </>
      )}
    </div>
  );
}
