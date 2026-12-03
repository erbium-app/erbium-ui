import { Schema } from "effect";

/** A prompt with something in it besides whitespace. */
export const Prompt = Schema.String.check(
  Schema.makeFilter((value) =>
    value.trim() === "" ? "Write a prompt for the agent." : undefined
  )
);

export const ChatId = Schema.Struct({ id: Schema.String });

/** A message id the client chose, so its live copy and the saved message share a key. */
const MessageId = Schema.String.check(
  Schema.makeFilter((value) =>
    /^[\w-]{1,64}$/u.test(value) ? undefined : "Expected a message id."
  )
);

/** The reply to a prompt takes the prompt's id, so the client knows it before it is saved. */
export const replyIdFor = (promptId: string) => `${promptId}-reply`;

export const NewChat = Schema.Struct({ prompt: Prompt });

/** The body of `POST /api/chat`: a new prompt, or none to answer the chat's last prompt. */
export const ChatRequest = Schema.Struct({
  chatId: Schema.String,
  prompt: Schema.optionalKey(Schema.Struct({ content: Prompt, id: MessageId })),
});

export type ChatRequestBody = typeof ChatRequest.Type;
