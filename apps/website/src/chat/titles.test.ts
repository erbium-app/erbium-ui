import { EventType } from "@tanstack/ai";
import { Effect } from "effect";
import { HttpRouter } from "effect/http";
import { describe, expect, it } from "vite-plus/test";

import { websiteApi } from "@/http/website";

import { titleRunId } from "./schema";
import { createChat, findChat } from "./store.server";
import { startTitle } from "./titles.server";

const { handler } = HttpRouter.toWebHandler(websiteApi, {
  disableLogger: true,
});

// What `joinRun` reads in the browser: the run's log, from its first event.
const readLog = async (chatId: string) => {
  const response = await handler(
    new Request(
      `http://site.test/api/chat?offset=-1&runId=${titleRunId(chatId)}`
    )
  );

  return await response.text();
};

const events = (log: string) =>
  [...log.matchAll(/^data: (?<data>.+)$/gmu)].map(
    (match) =>
      // SAFETY: each data line of the log is one event the run wrote.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- read by the assertions below.
      JSON.parse(match.groups?.data ?? "") as {
        type: EventType;
        delta?: string;
      }
  );

describe(startTitle, () => {
  it("lists the chat untitled, then streams its title into a log of its own", async () => {
    const id = crypto.randomUUID();
    createChat(id, "ws-atlas");
    await Effect.runPromise(
      startTitle(id, "Can you explain the router loaders?")
    );

    expect(findChat(id)?.title).toBe("");

    const deltas = events(await readLog(id)).flatMap((event) =>
      event.type === EventType.TEXT_MESSAGE_CONTENT ? [event.delta] : []
    );

    expect(deltas.length).toBeGreaterThan(1);
    expect(deltas.join("")).toBe("Explain router loaders");
    expect(findChat(id)?.title).toBe("Explain router loaders");
  });

  it("names a chat by its first line when the summary is empty", async () => {
    const id = crypto.randomUUID();
    createChat(id, "ws-atlas");
    await Effect.runPromise(startTitle(id, "?!\nmore"));
    await readLog(id);

    await expect.poll(() => findChat(id)?.title).toBe("?!");
  });
});
