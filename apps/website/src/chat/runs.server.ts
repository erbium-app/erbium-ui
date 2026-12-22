import {
  EventType,
  RUN_CANCEL_REASON,
  memoryStream,
  resumeServerSentEventsResponse,
  toServerSentEventsResponse,
} from "@tanstack/ai";
import type { chatParamsFromRequestBody } from "@tanstack/ai";
import * as AI from "@tanstack/ai-effect";
import { withPersistence } from "@tanstack/ai-persistence";
import { Effect, Latch, Stream } from "effect";

import { agentModel, generateImage, listFiles, readFile } from "./agent.server";
import { persistence } from "./persistence.server";
import { openSteering, showSteering, steering } from "./steering.server";
import { WorkspaceLive } from "./workspace.server";

/*
 * The agent's runs, as in TanStack AI's persistent-chat example. A run starts on the server and
 * belongs to no request: it writes its events to a log, and every reader reads the log. The
 * page that sent the prompt, a reload and a second tab are all readers, so a reload never ends
 * a run. Only Stop does.
 *
 * Runs, their logs (`memoryStream`) and the chats they belong to live in this process's memory.
 */

type ChatParams = Awaited<ReturnType<typeof chatParamsFromRequestBody>>;

/** What a run needs: its chat, its id, the conversation and any answers to its approvals. */
export type RunInput = Pick<
  ChatParams,
  "messages" | "resume" | "runId" | "threadId"
>;

declare global {
  // oxlint-disable-next-line no-var -- a global declaration is how `globalThis` gains a property.
  var erbiumRuns:
    | { live: Map<string, AbortController>; early: Set<string> }
    | undefined;
}

// On `globalThis`, so the runs survive hot reloads.
globalThis.erbiumRuns ??= { early: new Set(), live: new Map() };

const runs = globalThis.erbiumRuns;

// A Stop can arrive before the request that starts its run. It is kept this long.
const earlyCancelMs = 60_000;

/**
 * Starts a run and resolves once it is under way: its prompt and run record are saved, so a
 * chat that loads now shows the prompt and follows the run. Starting a run twice starts it once,
 * and a run stopped before it started never starts.
 */
export const startRun = Effect.fn("startRun")(function* start(input: RunInput) {
  const { runId } = input;

  if (runs.live.has(runId) || runs.early.delete(runId)) {
    return;
  }

  const controller = new AbortController();

  runs.live.set(runId, controller);

  const started = yield* Latch.make();
  const closeSteering = openSteering(input.threadId);

  const events = yield* Stream.toAsyncIterableEffect(
    AI.chat({
      adapter: agentModel(),
      messages: input.messages,
      // No streaming snapshots: a reader who rejoins replays the log, which would repeat them.
      middleware: [withPersistence(persistence), steering],
      resume: input.resume,
      runId: input.runId,
      threadId: input.threadId,
      tools: [listFiles, readFile, generateImage],
    }).pipe(
      // `withPersistence` saves the prompt and the run record before the run starts.
      Stream.tap((event) =>
        event.type === EventType.RUN_STARTED ? started.open : Effect.void
      ),
      Stream.flatMap((event) => Stream.fromIterable(showSteering(event))),
      // The run's tools read a workspace that opens with the run and closes when it ends.
      Stream.provide(WorkspaceLive),
      Stream.ensuring(
        Effect.andThen(
          started.open,
          Effect.andThen(
            closeSteering,
            Effect.sync(() => runs.live.delete(runId))
          )
        )
      )
    )
  );

  // TanStack AI's response writes the run to its log. Nobody reads this one: draining it drives
  // the run, and readers follow the log instead.
  const log = toServerSentEventsResponse(events, {
    abortController: controller,
    durability: { adapter: memoryStream({ runId }) },
  });

  void log.body?.pipeTo(new WritableStream());

  yield* started.await;
});

/** A run's events from its first, then live until it ends. */
export const readRun = (runId: string) =>
  resumeServerSentEventsResponse({
    adapter: memoryStream({ offset: "-1", runId }),
  });

/**
 * A reader coming back to a run: a dropped connection that names the last offset it read, or a
 * reload that joins a run still going. Reads on from there; `undefined` when the request names no
 * offset.
 */
export const rejoinRun = (request: Request) => {
  const log = memoryStream(request);

  return log.resumeFrom() === null
    ? undefined
    : resumeServerSentEventsResponse({ adapter: log });
};

/** Stop: ends the run, or a run whose request hasn't arrived yet. */
export const cancelRun = (runId: string) =>
  Effect.sync(() => {
    const run = runs.live.get(runId);

    if (run !== undefined) {
      run.abort(RUN_CANCEL_REASON);

      return;
    }

    runs.early.add(runId);
    setTimeout(() => {
      runs.early.delete(runId);
    }, earlyCancelMs);
  });
