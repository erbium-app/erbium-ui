import { Schema } from "effect";

/** A prompt with something in it besides whitespace. */
export const Prompt = Schema.String.check(
  Schema.makeFilter((value) =>
    value.trim() === "" ? "Write a prompt for the agent." : undefined
  )
);

/** A chat as the store keeps it. Its transcript lives in TanStack AI's persistence store. */
export const Chat = Schema.Struct({
  id: Schema.String,
  workspaceId: Schema.String,
  title: Schema.String,
  /** Milliseconds since the epoch. */
  updatedAt: Schema.Number,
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

const TitleResult = Schema.Struct({ summary: Schema.String });

/** The title generation's final result, as its `generation:result` event carries it. */
export const isTitleResult = (
  value: unknown
): value is typeof TitleResult.Type => Schema.is(TitleResult)(value);
