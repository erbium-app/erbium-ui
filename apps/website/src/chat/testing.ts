import type { Target } from "@erbium-ui/react/session";
import { initialView, stopView } from "@erbium/showcase/scripted-session";
import { Schema } from "effect";

import { scriptedRun } from "./agent";
import { RunRequest } from "./schema";
import type { Saved } from "./tools";

export interface TestRun {
  target: Target | undefined;
  reply: (text: string) => void;
  runId: string;
  text: string;
  threadId: string;
}

export interface Steering {
  settle: (taken: boolean) => void;
  text: string;
}

const empty = (sessionId: string): Saved => ({
  version: 1,
  view: { ...initialView, sessionId },
  activeRun: null,
});

export const scriptedAgent = (
  answer?: string,
  runs: TestRun[] = [],
  steered: Steering[] = [],
  fail = () => false
) => {
  const chats = new Map<string, Saved>();
  const streams = new Map<string, ReadableStream<Uint8Array>>();

  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(
      new URL(input instanceof Request ? input.url : input, "http://site.test"),
      init
    );

    const { searchParams } = new URL(request.url);

    if (request.method === "GET") {
      const runId = searchParams.get("runId");

      if (runId !== null) {
        return new Response(streams.get(runId));
      }

      const id = searchParams.get("threadId") ?? "";

      return Response.json(chats.get(id) ?? empty(id));
    }

    const { command } = Schema.decodeUnknownSync(RunRequest)(
      await request.json()
    );

    const { sessionId: threadId, action } = command;
    const base = chats.get(threadId) ?? empty(threadId);

    if (action._tag === "Control") {
      if (action.control._tag === "Steer") {
        const { text } = action.control.prompt;

        // oxlint-disable-next-line promise/avoid-new -- the test settles each steering request.
        return await new Promise<Response>((resolve) => {
          steered.push({
            text,
            settle: (taken) => {
              resolve(
                Response.json(taken ? base : { error: "Too late to steer" })
              );
            },
          });
        });
      }

      const stopped: Saved = {
        ...base,
        activeRun: null,
        view: stopView(base.view),
      };

      chats.set(threadId, stopped);

      return Response.json(stopped);
    }

    if (fail()) {
      return new Response(null, { status: 503 });
    }

    const runId = crypto.randomUUID();
    const [first] = scriptedRun(base.view, command);

    if (first === undefined) {
      throw new Error("Missing first frame");
    }

    const started: Saved = { version: 1, view: first.view, activeRun: runId };
    chats.set(threadId, started);
    streams.set(
      runId,
      new ReadableStream<Uint8Array>({
        start(controller) {
          const reply = (text: string) => {
            for (const { view } of scriptedRun(base.view, command, text)) {
              const frame: Saved = {
                view,
                version: 1,
                activeRun: view.state === "working" ? runId : null,
              };

              chats.set(threadId, frame);
              controller.enqueue(
                new TextEncoder().encode(`data: ${JSON.stringify(frame)}\n\n`)
              );
            }

            controller.close();
          };

          runs.push({
            threadId,
            runId,
            reply,
            target: first.view.turn?.target,
            text: action.prompt.text,
          });

          if (answer !== undefined) {
            reply(answer);
          }
        },
      })
    );

    return Response.json(started);
  };
};
