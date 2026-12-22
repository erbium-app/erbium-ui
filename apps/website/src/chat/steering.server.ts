import { EventType, defineChatMiddleware } from "@tanstack/ai";
import type { StreamChunk } from "@tanstack/ai";
import { Deferred, Effect, Schema } from "effect";

import { Steer } from "./schema";

/*
 * Prompts for a reply that is running. A run takes them in between its steps: once its tools have
 * answered and before it calls the model again, so the model reads them with the results. A run
 * that is already writing its answer has no such step left, and gives them back when it ends.
 */

type SteerPrompt = typeof Steer.Type;

interface Waiting {
  prompt: SteerPrompt;
  taken: Deferred.Deferred<boolean>;
}

declare global {
  // oxlint-disable-next-line no-var -- a global declaration is how `globalThis` gains a property.
  var erbiumSteering: Map<string, Waiting[]> | undefined;
}

// On `globalThis`, so it follows the runs through hot reloads.
globalThis.erbiumSteering ??= new Map();

const inboxes = globalThis.erbiumSteering;

const joined = "steer";

const isSteer = Schema.is(Steer);

/**
 * Gives a prompt to the chat's run. Resolves `true` once the run has taken it in, and `false` when
 * it ended first or there is none.
 */
export const steerRun = (prompt: SteerPrompt) =>
  Effect.gen(function* steer() {
    const inbox = inboxes.get(prompt.threadId);

    if (inbox === undefined) {
      return false;
    }

    // Asked again after a lost answer: one place in line, one answer.
    const asked = inbox.find((item) => item.prompt.id === prompt.id);

    if (asked) {
      return yield* Deferred.await(asked.taken);
    }

    const taken = yield* Deferred.make<boolean>();

    inbox.push({ prompt, taken });

    return yield* Deferred.await(taken);
  });

/** Opens a chat's run to steering, and returns how to close it: what still waits is given back. */
export const openSteering = (threadId: string) => {
  const inbox: Waiting[] = [];

  inboxes.set(threadId, inbox);

  return Effect.suspend(() => {
    if (inboxes.get(threadId) === inbox) {
      inboxes.delete(threadId);
    }

    // oxlint-disable-next-line github/array-foreach -- Effect.forEach is not the array method.
    return Effect.forEach(
      inbox.splice(0),
      ({ taken }) => Deferred.succeed(taken, false),
      { discard: true }
    );
  });
};

/** Puts the waiting prompts in the conversation before each model call but the first. */
export const steering = defineChatMiddleware({
  name: "steering",
  onConfig: async (ctx, config) => {
    if (ctx.phase !== "beforeModel" || ctx.iteration === 0) {
      return null;
    }

    const arrived = inboxes.get(ctx.threadId)?.splice(0) ?? [];

    if (arrived.length === 0) {
      return null;
    }

    for (const { prompt } of arrived) {
      ctx.emitCustomEvent(joined, prompt);
    }

    await Effect.runPromise(
      Effect.all(arrived.map(({ taken }) => Deferred.succeed(taken, true)))
    );

    return {
      messages: [
        ...config.messages,
        ...arrived.map(({ prompt: { id, metadata, text } }) => ({
          id,
          metadata,
          content: text,
          role: "user" as const,
        })),
      ],
    };
  },
});

/**
 * A prompt that joined, as the message it is: every reader of the run then shows it in its place,
 * as the saved chat will. Other events pass.
 */
export const showSteering = (event: StreamChunk): StreamChunk[] => {
  if (event.type !== EventType.CUSTOM || event.name !== joined) {
    return [event];
  }

  const prompt: unknown = event.value;

  if (!isSteer(prompt)) {
    return [event];
  }

  const { id: messageId, metadata, text } = prompt;

  return [
    { messageId, metadata, role: "user", type: EventType.TEXT_MESSAGE_START },
    { messageId, delta: text, type: EventType.TEXT_MESSAGE_CONTENT },
    { messageId, type: EventType.TEXT_MESSAGE_END },
  ];
};
