import { toolDefinition } from "@tanstack/ai";
import * as AI from "@tanstack/ai-effect";
import type { UIMessage } from "@tanstack/ai-react";
import { Schema } from "effect";

/*
 * The agent's tools as both sides see them. The server runs them (`agent.server.ts`); the page
 * passes the same definitions to `useChat`, which types each tool call's `name`, `input` and
 * `output` from them. A definition without an implementation never runs in the browser.
 */

export const listFilesDefinition = toolDefinition({
  description: "List the files in the workspace.",
  inputSchema: AI.toolSchema(Schema.Struct({})),
  name: "list_files",
  outputSchema: AI.toolSchema(
    Schema.Struct({ paths: Schema.Array(Schema.String) })
  ),
});

export const ReadFileInput = Schema.Struct({ path: Schema.String });

export const readFileDefinition = toolDefinition({
  description: "Read a file in the workspace.",
  inputSchema: AI.toolSchema(ReadFileInput),
  name: "read_file",
  outputSchema: AI.toolSchema(Schema.Struct({ content: Schema.String })),
});

export const GenerateImageInput = Schema.Struct({ prompt: Schema.String });

export const GeneratedImage = Schema.Struct({
  alt: Schema.String,
  height: Schema.Number,
  id: Schema.String,
  src: Schema.String,
  width: Schema.Number,
});

export const generateImageDefinition = toolDefinition({
  description: "Generate images from a prompt.",
  inputSchema: AI.toolSchema(GenerateImageInput),
  name: "generate_image",
  outputSchema: AI.toolSchema(
    Schema.Struct({ images: Schema.Array(GeneratedImage) })
  ),
});

export const agentTools = [
  listFilesDefinition,
  readFileDefinition,
  generateImageDefinition,
] as const;

/** A message in a chat with the agent, its tool calls typed by `agentTools`. */
export type AgentMessage = UIMessage<typeof agentTools>;
