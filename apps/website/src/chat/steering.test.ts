import { EventType } from "@tanstack/ai";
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

const run = async (threadId: string, content: string) =>
  await post("/api/chat", {
    threadId,
    context: [],
    forwardedProps: { workspaceSlug: "atlas" },
    messages: [{ content, id: "prompt", role: "user" }],
    runId: crypto.randomUUID(),
    state: {},
    tools: [],
  });

const steer = async (threadId: string, id: string, text: string) => {
  const response = await post("/api/chat/steer", { id, text, threadId });

  return Schema.decodeUnknownSync(Schema.Boolean)(await response.json());
};

const Saved = Schema.Struct({
  messages: Schema.Array(
    Schema.Struct({ id: Schema.String, role: Schema.String })
  ),
});

const saved = async (threadId: string) => {
  const response = await handler(
    new Request(`http://site.test/api/chat?threadId=${threadId}`)
  );

  const { messages } = Schema.decodeUnknownSync(Saved)(await response.json());

  return messages.map(({ id, role }) => (role === "user" ? id : role));
};

describe("steering a run", () => {
  it("joins between two steps, for the open page and the saved chat alike", async () => {
    const threadId = crypto.randomUUID();
    const reply = await run(threadId, "Explain the router");
    const taken = steer(threadId, "steered", "Use short sentences");
    const again = steer(threadId, "steered", "Use short sentences");
    const log = await reply.text();

    await expect(Promise.all([taken, again])).resolves.toStrictEqual([
      true,
      true,
    ]);

    const start = `"messageId":"steered"`;

    expect(log.split(start)).toHaveLength(4);
    // After the tools answered, before the reply that quotes it.
    expect(log.indexOf(start)).toBeGreaterThan(
      log.lastIndexOf(EventType.TOOL_CALL_RESULT)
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

    const reply = await run(threadId, "Explain the router");
    let late: Promise<boolean> | undefined;
    const decoder = new TextDecoder();

    for await (const chunk of reply.body ?? []) {
      if (
        decoder.decode(chunk, { stream: true }).includes("TEXT_MESSAGE_CONTENT")
      ) {
        late ??= steer(threadId, "late", "Too late");
      }
    }

    await expect(late).resolves.toBeFalsy();
    await expect(saved(threadId)).resolves.not.toContain("late");
  });
});
