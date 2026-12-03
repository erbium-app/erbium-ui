import type { UIMessage } from "@tanstack/ai-react";
import { Option, Schema } from "effect";

const parseJson = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Unknown)
);

/** The parts of `reconstructChat`'s answer the page relies on. */
const isTranscript = Schema.is(
  Schema.Struct({
    messages: Schema.Array(
      Schema.Struct({
        id: Schema.String,
        parts: Schema.Array(Schema.Unknown),
        role: Schema.Literals(["system", "user", "assistant", "activity"]),
      })
    ),
  })
);

/** The messages in a transcript from `loadTranscript`, or none when it cannot be read. */
export const parseTranscript = (transcript: string): UIMessage[] =>
  Option.match(Option.filter(parseJson(transcript), isTranscript), {
    onNone: () => [],
    onSome: ({ messages }) =>
      // SAFETY: each message has an id, a role and a list of parts, checked above. The parts are TanStack AI's, written by `reconstructChat` on our server, and it publishes no schema for them.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- TanStack AI publishes no schema for message parts; see the SAFETY note.
      messages as UIMessage[],
  });
