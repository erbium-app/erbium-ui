import { Schema } from "effect";

/** A prompt with something in it besides whitespace. */
export const Prompt = Schema.String.check(
  Schema.makeFilter((value) =>
    value.trim() === "" ? "Write a prompt for the agent." : undefined
  )
);

export const ChatId = Schema.Struct({ id: Schema.String });

export const NewChat = Schema.Struct({ prompt: Prompt });
