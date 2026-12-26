import { Schema } from "effect";

/** A prompt with something in it besides whitespace. */
export const Prompt = Schema.String.check(
  Schema.makeFilter((value) =>
    value.trim() === "" ? "Write a prompt for the agent." : undefined
  )
);

/** A chat as the store keeps it. Its transcript lives in memory with its runs. */
export const Chat = Schema.Struct({
  id: Schema.String,
  workspaceId: Schema.String,
  title: Schema.String,
  /** Milliseconds since the epoch. */
  updatedAt: Schema.Number,
});

/** One file of a prompt, as OpenCode's prompt input names it. */
export const PromptFile = Schema.Struct({
  description: Schema.optional(Schema.String),
  name: Schema.optional(Schema.String),
  uri: Schema.String,
});

export const PromptInput = Schema.Struct({
  files: Schema.optional(Schema.Array(PromptFile)),
  metadata: Schema.optional(Schema.Record(Schema.String, Schema.Unknown)),
  text: Prompt,
});

/** Starts a run with one OpenCode prompt. */
export const RunRequest = Schema.Struct({
  id: Schema.optional(Schema.String),
  prompt: PromptInput,
  runId: Schema.String,
  threadId: Schema.String,
  workspaceSlug: Schema.String,
});

/** A prompt for the chat's running reply. Its `id` becomes the message's. */
export const Steer = Schema.Struct({
  id: Schema.String,
  metadata: Schema.optional(Schema.Record(Schema.String, Schema.Unknown)),
  text: Prompt,
  threadId: Schema.String,
});

/*
 * A new chat has an empty title until the title generation that runs beside its first reply ends.
 * The generation is a run of its own, so any page can read it from its log under this id.
 */
export const titleRunId = (chatId: string) => `title-${chatId}`;

const TitleResult = Schema.Struct({
  summary: Schema.String,
  type: Schema.Literal("title.completed"),
});

/** The title generation's final result, as its log carries it. */
export const isTitleResult = (
  value: unknown
): value is typeof TitleResult.Type => Schema.is(TitleResult)(value);
