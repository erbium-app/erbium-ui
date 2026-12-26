/* oxlint-disable sonarjs/shorthand-property-grouping -- the request body mirrors OpenCode prompt fields in order. */
import { Schema } from "effect";
import { HttpRouter } from "effect/http";
import { describe, expect, it } from "vite-plus/test";

import { websiteApi } from "@/http/website";

const { handler } = HttpRouter.toWebHandler(websiteApi, {
  disableLogger: true,
});

const post = async (path: string, body: typeof Schema.Json.Type) =>
  await handler(
    new Request(`http://site.test${path}`, {
      body: JSON.stringify(body),
      headers: { "content-type": "application/json" },
      method: "POST",
    })
  );

const start = async (threadId: string, content: string) => {
  const runId = crypto.randomUUID();

  const response = await post("/api/chat", {
    id: "prompt",
    prompt: { text: content },
    runId,
    threadId,
    workspaceSlug: "atlas",
  });

  expect(response.ok).toBeTruthy();

  return runId;
};

const log = async (runId: string) => {
  const response = await handler(
    new Request(
      `http://site.test/api/chat?runId=${encodeURIComponent(runId)}&offset=0`
    )
  );

  return await response.text();
};

const steer = async (threadId: string, id: string, text: string) => {
  const response = await post("/api/chat/steer", { id, text, threadId });

  return Schema.decodeUnknownSync(Schema.Boolean)(await response.json());
};

const Saved = Schema.Struct({
  state: Schema.Struct({
    messages: Schema.Array(
      Schema.Struct({ id: Schema.String, type: Schema.String })
    ),
  }),
});

const saved = async (threadId: string) => {
  const response = await handler(
    new Request(`http://site.test/api/chat?threadId=${threadId}`)
  );

  const { state } = Schema.decodeUnknownSync(Saved)(await response.json());

  return state.messages
    .filter(({ type }) => type !== "idle")
    .map(({ id, type }) => (type === "user" ? id : "assistant"));
};

describe("steering a run", () => {
  it("joins between two steps, for the open page and the saved chat alike", async () => {
    const threadId = crypto.randomUUID();
    const runId = await start(threadId, "Explain the router");
    const taken = steer(threadId, "steered", "Use short sentences");
    const again = steer(threadId, "steered", "Use short sentences");

    await expect(Promise.all([taken, again])).resolves.toStrictEqual([
      true,
      true,
    ]);

    const events = await log(runId);

    expect(events).toContain('"inboxID":"steered"');
    // Between the tool step and the step that writes the reply.
    expect(events.indexOf('"inboxID":"steered"')).toBeGreaterThan(
      events.indexOf('"type":"session.tool.success"')
    );
    expect(events.indexOf('"inboxID":"steered"')).toBeLessThan(
      events.indexOf(`"assistantMessageID":"msg_${runId}_step2"`)
    );
    await expect(saved(threadId)).resolves.toStrictEqual([
      "prompt",
      "assistant",
      "steered",
      "assistant",
    ]);
  });

  it("gives a prompt back when no step is left, or nothing runs", async () => {
    const threadId = crypto.randomUUID();

    await expect(steer(threadId, "early", "Hello")).resolves.toBeFalsy();

    const runId = await start(threadId, "Explain the router");

    const response = await handler(
      new Request(
        `http://site.test/api/chat?runId=${encodeURIComponent(runId)}&offset=0`
      )
    );

    let late: Promise<boolean> | undefined;
    const decoder = new TextDecoder();

    for await (const chunk of response.body ?? []) {
      if (decoder.decode(chunk, { stream: true }).includes("session.text")) {
        late ??= steer(threadId, "late", "Too late");
      }
    }

    await expect(late).resolves.toBeFalsy();
    await expect(saved(threadId)).resolves.not.toContain("late");
  });
});
