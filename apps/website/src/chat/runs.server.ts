import {
  RUN_CANCEL_REASON,
  requestRunCancel,
  wasCancelRequested,
} from "@tanstack/ai";
import { Effect, Fiber } from "effect";

import { persistence } from "./persistence.server";

/*
 * How Stop ends a run. A durable run outlives its request: a reload or a dropped connection leaves
 * it running, and only `stop()` cancels it, through `POST /api/chat/cancel`. The cancel takes
 * TanStack AI's two bands:
 *
 * - Durable: `requestRunCancel` marks the run record, which every server process reads. The process
 *   that drives a run checks its record while the run streams, so a Stop that reached another
 *   process still ends it.
 * - In-process: when the Stop reaches the driving process, it aborts the run at once.
 *
 * The driven runs live on `globalThis`, so they survive hot reloads.
 */

interface Driven {
  readonly controller: AbortController;
  readonly watcher: Fiber.Fiber<void>;
}

declare global {
  // oxlint-disable-next-line no-var -- a global declaration is how `globalThis` gains a property.
  var erbiumRuns: { live: Map<string, Driven>; early: Set<string> } | undefined;
}

globalThis.erbiumRuns ??= { early: new Set(), live: new Map() };

const runs = globalThis.erbiumRuns;
const records = persistence.stores.runs;

// A Stop can arrive before its chat request, while the run has no record. It is kept this long.
const earlyCancelMs = 60_000;

// How often the driving process reads the run record for a Stop sent elsewhere.
const cancelCheck = "1 second";

const cancel = (controller: AbortController) => {
  controller.abort(RUN_CANCEL_REASON);
};

/** Reads the run record until a Stop lands on it, then cancels the run. */
const watchRecord = (runId: string, controller: AbortController) =>
  Effect.gen(function* watch() {
    while (!controller.signal.aborted) {
      yield* Effect.sleep(cancelCheck);

      if (
        yield* Effect.promise(
          async () => await wasCancelRequested(records, runId)
        )
      ) {
        cancel(controller);
      }
    }
  });

/** Registers a run this process drives and returns the controller that cancels it. */
export const startRun = (runId: string) =>
  Effect.gen(function* start() {
    const controller = new AbortController();

    // Stop was pressed before this request arrived: the run starts cancelled.
    if (runs.early.delete(runId)) {
      cancel(controller);
    }

    const watcher = yield* Effect.forkDetach(watchRecord(runId, controller));

    runs.live.set(runId, { controller, watcher });

    return controller;
  });

/** The run ended, so there is nothing left to cancel. */
export const endRun = (runId: string) =>
  Effect.gen(function* end() {
    const run = runs.live.get(runId);

    runs.live.delete(runId);

    if (run !== undefined) {
      yield* Fiber.interrupt(run.watcher);
    }
  });

/** Stop: marks the run record for whichever process drives it, and aborts it here if it runs here. */
export const cancelRun = (runId: string) =>
  Effect.gen(function* stop() {
    yield* Effect.promise(async () => {
      await requestRunCancel(records, runId);
    });

    const run = runs.live.get(runId);

    if (run === undefined) {
      runs.early.add(runId);
      setTimeout(() => {
        runs.early.delete(runId);
      }, earlyCancelMs);
    } else {
      cancel(run.controller);
    }
  });
