import { Schema } from "effect";

/** A prompt with something in it besides whitespace. */
export const Prompt = Schema.String.check(
  Schema.makeFilter((value) =>
    value.trim() === "" ? "Write a prompt for the agent." : undefined
  )
);

export const ChatId = Schema.Struct({ id: Schema.String });

export const NewChat = Schema.Struct({ prompt: Prompt });

/** The body of `POST /api/chat`: a new prompt, or none to answer the chat's last prompt. */
export const ChatRequest = Schema.Struct({
  chatId: Schema.String,
  prompt: Schema.optionalKey(Prompt),
});

export type ChatRequestBody = typeof ChatRequest.Type;
