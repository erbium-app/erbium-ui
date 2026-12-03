import { toolDefinition } from "@tanstack/ai";
import type { ModelMessage } from "@tanstack/ai";
import * as AI from "@tanstack/ai-effect";
import { fakeText } from "@tanstack/ai/testing";
import { Context, Effect, Layer, Schema } from "effect";

/*
 * A stand-in agent, so the app runs end to end without a model or an API key. A scripted model
 * thinks, calls two tools and then answers in Markdown, streamed as a model would. The tools are
 * real Effect server tools: they read files through the `Workspace` service, which a Layer gives
 * them in the API route. To answer for real, replace `agentModel` with a provider adapter such as
 * `openaiText("…")`; the tools and the route stay as they are.
 */

/** The files the agent can see. */
export class Workspace extends Context.Service<
  Workspace,
  {
    readonly list: Effect.Effect<readonly string[]>;
    readonly read: (path: string) => Effect.Effect<string, Error>;
  }
>()("Workspace") {}

const files = new Map([
  [
    "src/chat/agent.server.ts",
    `export const agentModel = (messages) =>
  fakeText({ model: "erbium-dev-agent" });`,
  ],
  [
    "src/chat/store.server.ts",
    `export const createChat = (prompt) => {
  const chat = { id: crypto.randomUUID(), pendingPrompt: prompt };
  chats.set(chat.id, chat);
  return chat;
};`,
  ],
  [
    "src/routes/api/chat.ts",
    `const stream = AI.chat({ adapter, messages, threadId, tools })
  .pipe(Stream.provide(WorkspaceLive));`,
  ],
]);

/** A fixed set of files. Read a repository or a sandbox here. */
export const WorkspaceLive = Layer.succeed(Workspace, {
  list: Effect.succeed([...files.keys()]),
  read: (path) => {
    const content = files.get(path);

    return content === undefined
      ? Effect.fail(new Error(`No file at ${path}.`))
      : Effect.succeed(content);
  },
});

const listFilesDefinition = toolDefinition({
  description: "List the files in the workspace.",
  inputSchema: AI.toolSchema(Schema.Struct({})),
  name: "list_files",
  outputSchema: AI.toolSchema(
    Schema.Struct({ paths: Schema.Array(Schema.String) })
  ),
});

const readFileDefinition = toolDefinition({
  description: "Read a file in the workspace.",
  inputSchema: AI.toolSchema(Schema.Struct({ path: Schema.String })),
  name: "read_file",
  outputSchema: AI.toolSchema(Schema.Struct({ content: Schema.String })),
});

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
// src/routes/api/chat.ts
const stream = AI.chat({ adapter, messages, threadId, tools })
  .pipe(Stream.provide(WorkspaceLive));
\`\`\`

| Part | Where it lives |
| :--- | :------------- |
| Chats | \`src/chat/store.server.ts\` |
| Agent | \`src/chat/agent.server.ts\` |
| Stream | \`src/routes/api/chat.ts\` |

This reply comes from the development agent. Replace \`agentModel\` with a provider adapter to answer for real.
`;

/**
 * The scripted model for one run: it thinks and looks around the workspace, then answers the
 * conversation's last prompt once the tool results come back.
 */
export const agentModel = () => {
  const model = fakeText({ model: "erbium-dev-agent", tokensPerSecond: 75 });

  model.setResponses([
    ({ request }) => {
      const prompt = textOf(
        request.messages.findLast((message) => message.role === "user") ?? {
          content: "",
          role: "user",
        }
      );

      return {
        thinking: `The question is about "${prompt.split("\n", 1)[0] ?? ""}". Before answering, list the workspace and read the agent, so the plan points at real files.`,
        toolCalls: [
          { input: {}, name: "list_files" },
          { input: { path: "src/routes/api/chat.ts" }, name: "read_file" },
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
