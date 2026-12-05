import { Schema } from "effect";

/** A prompt with something in it besides whitespace. */
export const Prompt = Schema.String.check(
  Schema.makeFilter((value) =>
    value.trim() === "" ? "Write a prompt for the agent." : undefined
  )
);

export const NewChat = Schema.Struct({ prompt: Prompt });

/** A chat as the store keeps it. Its transcript lives in TanStack AI's persistence store. */
export const Chat = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  /** Milliseconds since the epoch. */
  updatedAt: Schema.Number,
});
