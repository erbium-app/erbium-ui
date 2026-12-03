import type { ModelMessage } from "@tanstack/ai";
import * as AI from "@tanstack/ai-effect";
import { FakeTextAdapter } from "@tanstack/ai/testing";
import { Effect } from "effect";

import { listFilesDefinition, readFileDefinition } from "./tools";
import { Workspace } from "./workspace.server";

/*
 * A stand-in agent, so the app runs end to end without a model or an API key. A scripted model
 * thinks, calls its tools and then answers in Markdown, streamed as a model would. The tools are
 * real Effect server tools: they read files through the `Workspace` service, which a Layer opens
 * for each run in the HTTP API (`src/http/website.ts`). To answer for real, replace `agentModel` with a
 * provider adapter such as `openaiText("…")`; the tools and the API stay as they are.
 */

export const listFiles = AI.serverTool(listFilesDefinition, () =>
  Effect.gen(function* listWorkspace() {
    const workspace = yield* Workspace;

    return { paths: [...(yield* workspace.list)] };
  })
);

export const readFile = AI.serverTool(readFileDefinition, ({ path }) =>
  Effect.gen(function* readWorkspaceFile() {
    const workspace = yield* Workspace;

    return { content: yield* workspace.read(path) };
  })
);

const textOf = ({ content }: ModelMessage) =>
  Array.isArray(content)
    ? content
        .flatMap((part) => (part.type === "text" ? [part.content] : []))
        .join("")
    : (content ?? "");

const draftReply = (prompt: string, turn: number) => `${
  turn === 1 ? "Here is a first pass" : "Building on that"
}. You asked:

> ${prompt.replaceAll("\n", "\n> ")}

## Plan

1. **Understand** the request and the context of this conversation.
2. **Act** with the tools the agent has, and report each step.
3. **Answer** with the result, and what to check next.

\`\`\`ts
// src/http/website.ts
const events = yield* Stream.toAsyncIterableEffect(
  AI.chat({ adapter, messages, threadId, tools })
);
\`\`\`

| Part | Where it lives |
| :--- | :------------- |
| Chats | \`src/chat/store.server.ts\` |
| Agent | \`src/chat/agent.server.ts\` |
| Server | \`src/http/website.ts\` |

This reply comes from the development agent. Replace \`agentModel\` with a provider adapter to answer for real.
`;

/**
 * The scripted model for one run: it thinks and looks around the workspace, then answers the
 * conversation's last prompt once the tool results come back.
 */
/*
 * The scripted model, with a fixed id for each step that calls tools. A provider names the message
 * a tool call belongs to; without one, every reader makes up its own id, and a reader who rejoins a
 * run keeps the step twice: once from the saved chat and once from the log.
 */
class AgentModel extends FakeTextAdapter<"erbium-dev-agent"> {
  override async *chatStream(
    options: Parameters<FakeTextAdapter<"erbium-dev-agent">["chatStream"]>[0]
  ) {
    const step = `${options.runId ?? "run"}-step-${this.state.callCount}`;

    for await (const chunk of super.chatStream(options)) {
      yield chunk.type === "TOOL_CALL_START" &&
      chunk.parentMessageId === undefined
        ? { ...chunk, parentMessageId: step }
        : chunk;
    }
  }
}

export const agentModel = () => {
  const model = new AgentModel("erbium-dev-agent", {
    model: "erbium-dev-agent",
    tokensPerSecond: 75,
  });

  model.setResponses([
    ({ request }) => {
      const prompt = textOf(
        request.messages.findLast((message) => message.role === "user") ?? {
          content: "",
          role: "user",
        }
      );

      return {
        thinking: `The question is about "${prompt.split("\n", 1)[0] ?? ""}". Before answering, list the workspace, read the server and look for a README, so the plan points at real files.`,
        toolCalls: [
          { input: {}, name: "list_files" },
          { input: { path: "src/http/website.ts" }, name: "read_file" },
          // Not in the workspace: the tool fails with `FileNotFound`, and the run carries on.
          { input: { path: "README.md" }, name: "read_file" },
        ],
      };
    },
    ({ request }) => {
      const prompts = request.messages.filter(
        (message) => message.role === "user"
      );

      return {
        text: draftReply(textOf(prompts.at(-1) ?? prompts[0]), prompts.length),
      };
    },
  ]);

  return model;
};
