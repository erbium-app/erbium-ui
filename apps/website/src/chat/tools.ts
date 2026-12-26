import type {
  PromptFileAttachment,
  SessionMessageInfo,
} from "@erbium-ui/react/streaming-response";
import { Schema } from "effect";

/*
 * The schemas the scripted agent and transcript share: the inputs its tools take and the images
 * its image tool draws. Tool calls themselves are OpenCode assistant content entries.
 */

export const ReadFileInput = Schema.Struct({ path: Schema.String });

export const GenerateImageInput = Schema.Struct({ prompt: Schema.String });

export const GeneratedImage = Schema.Struct({
  alt: Schema.String,
  height: Schema.Number,
  id: Schema.String,
  src: Schema.String,
  width: Schema.Number,
});

/** A message in a chat with the agent, as OpenCode stores it. */
export type AgentMessage = SessionMessageInfo;

/** A prompt's words and files, as the run's first inbox item carries them. */
export interface AgentPrompt {
  readonly files?: readonly PromptFileAttachment[];
  // oxlint-disable-next-line anti-slop/no-unsafe-dictionary-type -- prompt metadata is open JSON carried through OpenCode's inbox payload.
  readonly metadata?: Readonly<Record<string, unknown>>;
  readonly text: string;
}
