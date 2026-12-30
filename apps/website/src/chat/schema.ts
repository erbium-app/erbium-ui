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

const Id = Schema.String.check(
  Schema.makeFilter((value) =>
    /^[a-zA-Z0-9_.:-]{1,160}$/u.test(value) ? undefined : "Invalid identifier"
  )
);

const Image = Schema.Struct({
  fileId: Id,
  bytes: Schema.Number.check(
    Schema.makeFilter((n) =>
      Number.isSafeInteger(n) && n >= 0 && n <= 4_000_000
        ? undefined
        : "Invalid size"
    )
  ),
  mediaType: Schema.String.check(
    Schema.makeFilter((type) =>
      /^image\/(?:png|jpeg|webp|gif|svg\+xml)$/u.test(type)
        ? undefined
        : "Unsupported image"
    )
  ),
});

const Input = Schema.Struct({
  text: Schema.String,
  images: Schema.optional(Schema.Array(Image)),
}).check(
  Schema.makeFilter(({ text, images }) => {
    const count = images?.length ?? 0;

    if (count > 16 || text.length > 32_768) {
      return "Prompt too large";
    }

    return text.trim() === "" && count === 0 ? "Invalid prompt" : undefined;
  })
);

export const Target = Schema.Struct({
  agentId: Id,
  hostId: Id,
  revision: Schema.Number,
  model: Schema.optional(Id),
  effort: Schema.optional(Id),
});

const Control = Schema.Union([
  Schema.Struct({ _tag: Schema.Literal("Interrupt") }),
  Schema.Struct({ _tag: Schema.Literal("Steer"), prompt: Input }),
  Schema.Struct({
    _tag: Schema.Literal("Decision"),
    questionId: Id,
    approved: Schema.Boolean,
  }),
  Schema.Struct({
    _tag: Schema.Literal("Reply"),
    questionId: Id,
    text: Prompt,
  }),
]);

export const RunRequest = Schema.Struct({
  workspaceSlug: Id,
  command: Schema.Struct({
    version: Schema.Literal(1),
    id: Id,
    sessionId: Id,
    action: Schema.Union([
      Schema.Struct({
        _tag: Schema.Literal("Start"),
        target: Target,
        prompt: Input,
      }),
      Schema.Struct({ _tag: Schema.Literal("Message"), prompt: Input }),
      Schema.Struct({
        _tag: Schema.Literal("Control"),
        turnId: Id,
        control: Control,
      }),
    ]),
  }),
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
