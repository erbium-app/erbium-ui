import type { Schema } from "effect";
import { HttpRouter } from "effect/http";
import { describe, expect, it } from "vite-plus/test";

import { websiteApi } from "@/http/website";

import { isSaved, target } from "./tools";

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

const send = async (
  sessionId: string,
  id: string,
  action: typeof Schema.Json.Type,
  version = 1
) =>
  await post("/api/chat", {
    workspaceSlug: "atlas",
    command: { sessionId, id, action, version },
  });

const start = async (sessionId: string, text: string) => {
  const response = await send(sessionId, "prompt", {
    target,
    _tag: "Start",
    prompt: { text },
  });

  const saved: unknown = await response.json();

  if (!isSaved(saved) || saved.activeRun === null) {
    throw new Error("Start failed");
  }

  return saved.activeRun;
};

const log = async (runId: string) => {
  const response = await handler(
    new Request(
      `http://site.test/api/chat?runId=${encodeURIComponent(runId)}&offset=0`
    )
  );

  return await response.text();
};

const steer = async (sessionId: string, id: string, text: string) => {
  const response = await send(sessionId, id, {
    _tag: "Control",
    turnId: "turn-prompt",
    control: { _tag: "Steer", prompt: { text } },
  });

  return isSaved(await response.json());
};

const saved = async (id: string) => {
  const response = await handler(
    new Request(`http://site.test/api/chat?threadId=${id}`)
  );

  const value: unknown = await response.json();

  if (!isSaved(value)) {
    throw new Error("Invalid history");
  }

  return value.view.messages.map((message) => message.command.id);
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

    const applied = events.indexOf('"delivery":"applied"');

    expect(events).toMatch(
      /"status":"completed"[\s\S]*"delivery":"applied"[\s\S]*"kind":"Text"/u
    );

    expect(applied).toBeGreaterThan(events.indexOf('"status":"completed"'));
    expect(applied).toBeLessThan(events.indexOf('"kind":"Text"'));
    await expect(saved(threadId)).resolves.toStrictEqual(["prompt", "steered"]);
  });

  it.each([
    { ...target, model: "quick", effort: "high" },
    { ...target, hostId: "missing" },
  ])("rejects unsupported settings %o", async (choice) => {
    const response = await send(crypto.randomUUID(), "prompt", {
      _tag: "Start",
      target: choice,
      prompt: { text: "Hello" },
    });

    await expect(response.json()).resolves.toStrictEqual({
      error: "Unsupported session settings",
    });
  });

  it("rejects unknown versions", async () => {
    const response = await send(
      crypto.randomUUID(),
      "prompt",
      { target, _tag: "Start", prompt: { text: "Hello" } },
      2
    );

    expect(response.ok).toBe(false);
  });

  it("gives a prompt back when no step is left, or nothing runs", async () => {
    const threadId = crypto.randomUUID();

    await expect(steer(threadId, "early", "Hello")).resolves.toBe(false);

    const runId = await start(threadId, "Explain the router");

    const response = await handler(
      new Request(
        `http://site.test/api/chat?runId=${encodeURIComponent(runId)}&offset=0`
      )
    );

    let late: Promise<boolean> | undefined;
    const decoder = new TextDecoder();

    for await (const chunk of response.body ?? []) {
      if (decoder.decode(chunk, { stream: true }).includes('"kind":"Text"')) {
        late ??= steer(threadId, "late", "Too late");
      }
    }

    await expect(late).resolves.toBe(false);
    await expect(saved(threadId)).resolves.not.toContain("late");
  });
});
