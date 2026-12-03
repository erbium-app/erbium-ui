import { RUN_CANCEL_REASON } from "@tanstack/ai";
import { Effect } from "effect";

/*
 * The runs this process drives, so Stop can end one. A durable run outlives its request: a reload
 * or a dropped connection leaves it running, and only `stop()` cancels it, through
 * `POST /api/chat/cancel`. Both maps live on `globalThis`, so they survive hot reloads. With more
 * than one process, the cancel must reach the one that drives the run.
 */

declare global {
  // oxlint-disable-next-line no-var -- a global declaration is how `globalThis` gains a property.
  var erbiumRuns:
    | { live: Map<string, AbortController>; early: Set<string> }
    | undefined;
}

globalThis.erbiumRuns ??= { early: new Set(), live: new Map() };

const runs = globalThis.erbiumRuns;

// A Stop can arrive before its chat request. It is kept this long.
const earlyCancelMs = 60_000;

/** Registers a new run and returns the controller that cancels it. */
export const startRun = (runId: string) =>
  Effect.sync(() => {
    const controller = new AbortController();

    // Stop was pressed before this request arrived: the run starts cancelled.
    if (runs.early.delete(runId)) {
      controller.abort(RUN_CANCEL_REASON);
    }

    runs.live.set(runId, controller);

    return controller;
  });

/** The run ended, so there is nothing left to cancel. */
export const endRun = (runId: string) =>
  Effect.sync(() => {
    runs.live.delete(runId);
  });

export const cancelRun = (runId: string) =>
  Effect.sync(() => {
    const run = runs.live.get(runId);

    if (run === undefined) {
      runs.early.add(runId);
      setTimeout(() => {
        runs.early.delete(runId);
      }, earlyCancelMs);
    } else {
      run.abort(RUN_CANCEL_REASON);
    }
  });
