/* oxlint-disable anti-slop/no-unsafe-dictionary-type, anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion, anti-slop/no-conditional-empty-object-spread, sonarjs/shorthand-property-grouping, sonarjs/no-undefined-assignment, typescript/no-unsafe-type-assertion -- test doubles build scripted OpenCode wire events for the shared reducer. */
import {
  initialSessionState,
  reduceSessionEvents,
} from "@erbium-ui/react/streaming-response";
import type {
  OpenCodeEvent,
  OpenCodeSessionState,
} from "@erbium-ui/react/streaming-response";

/*
 * Test doubles for the chat endpoints, for tests that render the chat. `scriptedAgent` serves a
 * scripted OpenCode run: the POST answers with the run id and base session state, and following
 * the run streams its OpenCode v2 events. The server's own scripted run is tested with the
 * handlers in `agent.server.ts`, not here.
 */

const encoder = new TextEncoder();

const sessionID = "ses_script";
const model = { id: "workspace", providerID: "erbium" } as const;

const tokens = {
  cache: { read: 0, write: 0 },
  input: 100,
  output: 10,
  reasoning: 0,
};

interface ScriptOptions {
  /** A generated image the reply's `generate_image` tool returns. */
  image?:
    | {
        alt: string;
        height: number;
        id: string;
        src: string;
        width: number;
      }
    | undefined;
  reply?: string | undefined;
}

const buildEvents = (
  runId: string,
  promptID: string,
  text: string,
  metadata: Record<string, unknown> | undefined,
  options: ScriptOptions
) => {
  let created = 1_760_000_000_000;
  let seq = 0;
  let durable = 0;
  const events: OpenCodeEvent[] = [];

  const push = (
    type: string,
    data: Record<string, unknown>,
    isDurable = true
  ) => {
    created += 1;
    seq += 1;

    if (isDurable) {
      durable += 1;
    }

    // SAFETY: a test event with the OpenCode envelope and the fields the reducer reads.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- scripted OpenCode event.
    events.push({
      ...(isDurable
        ? { durable: { aggregateID: sessionID, seq: durable, version: 1 } }
        : {}),
      created,
      data,
      id: `evt_${runId}_${String(seq)}`,
      type,
    } as unknown as OpenCodeEvent);
  };

  const step1 = `msg_${runId}_step1`;
  const step2 = `msg_${runId}_step2`;

  push("session.inbox.enqueued", {
    inboxID: promptID,
    item: {
      delivery: "queue",
      payload: { text, ...(metadata === undefined ? {} : { metadata }) },
      type: "user",
    },
    sessionID,
  });
  push("session.status", { sessionID, status: { type: "busy" } }, false);
  push("session.execution.started", { sessionID });
  push("session.inbox.delivered", { inboxID: promptID, sessionID });

  if (options.image !== undefined) {
    push("session.step.started", {
      agent: "workspace",
      assistantMessageID: step1,
      credentialID: undefined,
      model,
      sessionID,
      started: created,
    });
    push("session.tool.input.started", {
      assistantMessageID: step1,
      id: "call_image",
      name: "generate_image",
      sessionID,
    });
    push("session.tool.input.ended", {
      assistantMessageID: step1,
      id: "call_image",
      sessionID,
      text: JSON.stringify({ prompt: "a lighthouse" }),
    });
    push("session.tool.called", {
      assistantMessageID: step1,
      executed: true,
      id: "call_image",
      input: { prompt: "a lighthouse" },
      sessionID,
    });
    push("session.tool.success", {
      assistantMessageID: step1,
      content: [{ text: "Generated 1 image.", type: "text" }],
      executed: true,
      id: "call_image",
      metadata: { images: [options.image] },
      sessionID,
    });
    push("session.step.ended", {
      assistantMessageID: step1,
      cost: 0.001,
      finish: "tool-calls",
      sessionID,
      tokens,
    });
  }

  const reply = options.reply ?? "A scripted reply.";

  push("session.step.started", {
    agent: "workspace",
    assistantMessageID: step2,
    credentialID: undefined,
    model,
    sessionID,
    started: created,
  });
  push("session.text.started", {
    assistantMessageID: step2,
    ordinal: 0,
    sessionID,
  });
  push(
    "session.text.delta",
    {
      assistantMessageID: step2,
      delta: reply,
      ordinal: 0,
      sessionID,
    },
    false
  );
  push("session.text.ended", {
    assistantMessageID: step2,
    ordinal: 0,
    sessionID,
    text: reply,
  });
  push("session.step.ended", {
    assistantMessageID: step2,
    cost: 0.001,
    finish: "stop",
    sessionID,
    tokens,
  });
  push("session.execution.succeeded", { sessionID });
  push("session.status", { sessionID, status: { type: "idle" } }, false);

  return events;
};

/**
 * A `fetch` that serves the chat endpoints from scripted OpenCode runs. Each prompt gets the same
 * scripted reply (and optional image tool), folded by the same reducer the client uses.
 */
export const scriptedAgent = (
  reply = "A scripted reply.",
  options: ScriptOptions = {}
) => {
  const chats = new Map<string, OpenCodeSessionState>();
  const runs = new Map<string, OpenCodeEvent[]>();

  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(
      new URL(input instanceof Request ? input.url : input, "http://site.test"),
      init
    );

    const url = new URL(request.url);

    if (request.method === "GET") {
      const runId = url.searchParams.get("runId");

      if (runId !== null) {
        const events = runs.get(runId);

        if (events === undefined) {
          return Response.json("not found", { status: 404 });
        }

        const after = Number(url.searchParams.get("offset") ?? "0");

        const body = events
          .slice(after)
          .map(
            (event, index) =>
              `id: ${String(after + index + 1)}\ndata: ${JSON.stringify(event)}\n\n`
          )
          .join("");

        return new Response(
          new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(encoder.encode(body));
              controller.close();
            },
          }),
          { headers: { "content-type": "text/event-stream" } }
        );
      }

      const threadId = url.searchParams.get("threadId") ?? "";

      return Response.json({
        activeRun: null,
        state: chats.get(threadId) ?? initialSessionState,
      });
    }

    if (url.pathname.endsWith("/cancel")) {
      return Response.json({});
    }

    if (url.pathname.endsWith("/steer")) {
      return Response.json(false);
    }

    const body = (await request.json()) as {
      id?: string;
      prompt: {
        metadata?: Record<string, unknown>;
        text: string;
      };
      runId: string;
      threadId: string;
    };

    const base = chats.get(body.threadId) ?? initialSessionState;

    const events = buildEvents(
      body.runId,
      body.id ?? `msg_${crypto.randomUUID()}`,
      body.prompt.text,
      body.prompt.metadata,
      { image: options.image, reply: options.reply ?? reply }
    );

    const final = reduceSessionEvents(events, base);

    runs.set(body.runId, events);
    chats.set(body.threadId, final);

    return Response.json({ runId: body.runId, state: base });
  };
};
