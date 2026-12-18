import type { ModelMessage } from "@tanstack/ai";
import * as AI from "@tanstack/ai-effect";
import { FakeTextAdapter } from "@tanstack/ai/testing";
import { Effect } from "effect";

import {
  generateImageDefinition,
  listFilesDefinition,
  readFileDefinition,
} from "./tools";
import { Workspace } from "./workspace.server";

/*
 * A stand-in agent, so the app runs end to end without a model or an API key. A scripted model
 * thinks, calls its tools and then answers in Markdown, streamed as a model would. The tools are
 * real Effect server tools: they read files through the `Workspace` service, which a Layer opens
 * for each run (`runs.server.ts`). To answer for real, replace `agentModel` with a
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

/** A small, stable number for a string, so a prompt always draws the same picture. */
const hashOf = (text: string) => {
  let hash = 7;

  for (const character of text) {
    hash = (hash * 31 + (character.codePointAt(0) ?? 0)) % 2_147_483_647;
  }

  return hash;
};

/*
 * A stand-in for an image model: a picture drawn from the prompt as SVG, so the chat shows real
 * generations without a provider. The same prompt draws the same picture.
 */
const drawImage = (prompt: string, index: number) => {
  const seed = hashOf(`${prompt}#${String(index)}`);
  const portrait = index % 2 === 1;
  const width = portrait ? 768 : 1024;
  const height = portrait ? 1024 : 768;
  const hue = seed % 360;

  const circles = Array.from({ length: 5 }, (_, circle) => {
    const value = hashOf(`${String(seed)}-${String(circle)}`);
    const x = value % width;
    const y = Math.floor(value / 256) % height;
    const radius = 80 + (value % 220);
    const tone = (hue + 40 * (circle + 1)) % 360;

    return `<circle cx="${String(x)}" cy="${String(y)}" r="${String(radius)}" fill="hsl(${String(tone)} 70% 60% / 0.55)"/>`;
  }).join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(width)} ${String(height)}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${String(hue)} 60% 22%)"/><stop offset="1" stop-color="hsl(${String((hue + 60) % 360)} 70% 45%)"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="40"/></filter></defs><rect width="100%" height="100%" fill="url(#g)"/><g filter="url(#b)">${circles}</g></svg>`;

  return {
    alt: `Generated image ${String(index + 1)} for: ${prompt}`,
    id: `image-${seed.toString(36)}`,
    src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    height,
    width,
  };
};

// Long enough for the step to show that it is working.
const generationTime = "1200 millis";

export const generateImage = AI.serverTool(
  generateImageDefinition,
  ({ prompt }) =>
    Effect.sleep(generationTime).pipe(
      Effect.as({ images: [0, 1].map((index) => drawImage(prompt, index)) })
    )
);

/** Whether a prompt asks for pictures, which the scripted model then generates. */
const asksForImages = (prompt: string) =>
  /\b(?:image|images|picture|photo|draw|illustration|poster|generate)\b/iu.test(
    prompt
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
// src/chat/runs.server.ts
AI.chat({ adapter, messages, threadId, tools });
\`\`\`

| Part | Where it lives |
| :--- | :------------- |
| Chats | \`src/chat/store.server.ts\` |
| Agent | \`src/chat/agent.server.ts\` |
| Runs | \`src/chat/runs.server.ts\` |

This reply comes from the development agent. Replace \`agentModel\` with a provider adapter to answer for real.
`;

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

/**
 * The scripted model for one run: it thinks and looks around the workspace, then answers the
 * conversation's last prompt once the tool results come back.
 */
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

      if (asksForImages(prompt)) {
        return {
          thinking: `The request asks for pictures of "${prompt.split("\n", 1)[0] ?? ""}". Generate two takes, one wide and one tall, so there is a choice.`,
          toolCalls: [{ input: { prompt }, name: "generate_image" }],
        };
      }

      return {
        thinking: `The question is about "${prompt.split("\n", 1)[0] ?? ""}". Before answering, list the workspace, read how runs start and look for a README, so the plan points at real files.`,
        toolCalls: [
          { input: {}, name: "list_files" },
          { input: { path: "src/chat/runs.server.ts" }, name: "read_file" },
          // Not in the workspace: the tool fails with `FileNotFound`, and the run carries on.
          { input: { path: "README.md" }, name: "read_file" },
        ],
      };
    },
    ({ request }) => {
      const prompts = request.messages.filter(
        (message) => message.role === "user"
      );

      const prompt = textOf(prompts.at(-1) ?? prompts[0]);

      return {
        text: asksForImages(prompt)
          ? "Here are two takes, one wide and one tall. Open one to look closer, and describe what to change."
          : draftReply(prompt, prompts.length),
      };
    },
  ]);

  return model;
};
