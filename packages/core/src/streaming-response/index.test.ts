import { describe, expect, it } from "vite-plus/test";

// @vitest-environment node
import type { SessionItem, SessionView } from "#session/index";

import { isRemoteUrl, isResponseBusy, isResponsePending } from "./index";

const baseView: SessionView = {
  sessionId: "session",
  seq: 0,
  state: "working",
  turns: [],
  items: [],
  questions: [],
  messages: [],
  usage: [],
  children: [],
  nativeChildren: [],
  handoffs: [],
};

const currentTurn = {
  sessionId: "session",
  id: "turn",
  attemptId: "attempt",
  commandId: "command",
  target: { agentId: "agent", hostId: "host", revision: 1 },
};

const textRow: SessionItem = {
  attemptId: "attempt",
  itemId: "text",
  kind: "Text",
  status: "streaming",
};

describe(isResponseBusy, () => {
  it.each([
    ["working", true],
    ["waitingForPerson", false],
    ["waitingForChildren", false],
    ["finished", false],
    ["failed", false],
    ["stopped", false],
  ] as const)("is %s for %s", (state, busy) => {
    expect(isResponseBusy({ state })).toBe(busy);
  });
});

describe(isResponsePending, () => {
  it("waits on a working turn before the row starts", () => {
    expect(isResponsePending(baseView)).toBeTruthy();
    expect(isResponsePending({ ...baseView, state: "finished" })).toBeFalsy();
  });

  it("waits for the current attempt's running or streaming row without text", () => {
    const view = { ...baseView, turn: currentTurn };

    expect(isResponsePending(view, textRow)).toBeTruthy();
    expect(
      isResponsePending(view, {
        ...textRow,
        status: "running",
        preview: { _tag: "Preview", itemId: "text", revision: 1, text: "Hi" },
      })
    ).toBeFalsy();
    expect(
      isResponsePending(view, {
        ...textRow,
        status: "completed",
        item: { _tag: "Text", id: "text", text: "Hi" },
      })
    ).toBeFalsy();
    expect(
      isResponsePending(view, { ...textRow, status: "incomplete" })
    ).toBeFalsy();
    expect(
      isResponsePending(view, {
        ...textRow,
        attemptId: "older",
        status: "streaming",
      })
    ).toBeFalsy();
  });
});

describe(isRemoteUrl, () => {
  it.each([
    "https://example.com/a.png",
    "HTTP://example.com/a.png",
    "//example.com/a.png",
    "/\\example.com/a.png",
    "\\\\example.com/a.png",
    " https://example.com/a.png",
    "ht\ntps://example.com/a.png",
    "https:example.com/a.png",
    "https:/example.com/a.png",
    "http:example.com/a.png",
    "http:/example.com/a.png",
  ])("is true for %j", (url) => {
    expect(isRemoteUrl(url)).toBeTruthy();
  });

  it.each(["/a.png", "mailto:a@example.com"])("is false for %j", (url) => {
    expect(isRemoteUrl(url)).toBeFalsy();
  });
});
