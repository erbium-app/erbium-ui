import { describe, expect, it } from "vite-plus/test";

import { composerPhase, decideComposerAction } from "./action";
import type { ComposerAvailability, ComposerSessionState } from "./action";

const decide = (
  availability: ComposerAvailability,
  state: Partial<ComposerSessionState> = {}
) => {
  const { action, reason } = decideComposerAction(
    {
      canAnswer: false,
      canQueue: true,
      canStop: true,
      held: false,
      inLine: false,
      phase: "ready",
      ...state,
    },
    availability
  );

  return reason === null ? action : `${action}: ${reason}`;
};

describe(composerPhase, () => {
  it.each([
    ["loading", { isHydrating: true, status: "streaming" }],
    ["submitted", { isLoading: true, status: "submitted" }],
    ["streaming", { isLoading: true, status: "streaming" }],
    // A run joined after a reload, before the status follows.
    ["streaming", { isLoading: true, status: "ready" }],
    ["asking", { interrupts: [{}], status: "ready" }],
    // The answers are on their way, and the client still lists the questions.
    ["submitted", { interrupts: [{}], isLoading: true, status: "submitted" }],
    // Answers that did not get through leave the question open.
    ["asking", { interrupts: [{}], status: "error" }],
    ["error", { interrupts: [], status: "error" }],
    ["ready", { status: "ready" }],
  ] as const)("reads %s", (phase, chat) => {
    expect(composerPhase(chat)).toBe(phase);
  });
});

describe(decideComposerAction, () => {
  it.each([
    ["loading", "send: loading", "send: loading"],
    ["ready", "send: empty", "send"],
    ["submitted", "stop", "queue"],
    ["streaming", "stop", "queue"],
    ["asking", "send: empty", "queue"],
    ["error", "send: empty", "send"],
  ] as const)(
    "offers, while %s, %s for an empty draft and %s for a written one",
    (phase, empty, written) => {
      expect(decide("empty", { phase })).toBe(empty);
      expect(decide("ready", { phase })).toBe(written);
    }
  );

  it("resumes a held queue from an empty draft, and sends a written one", () => {
    expect(decide("empty", { held: true })).toBe("resume");
    expect(decide("ready", { held: true })).toBe("send");
    expect(decide("empty", { held: true, phase: "error" })).toBe("resume");
    expect(decide("empty", { held: true, phase: "streaming" })).toBe("stop");
  });

  it("joins the line of prompts that are about to go out", () => {
    expect(decide("ready", { inLine: true })).toBe("queue");
    expect(decide("empty", { inLine: true })).toBe("send: empty");
  });

  it("answers a question that takes text", () => {
    const asked = { canAnswer: true, phase: "asking" } as const;

    expect(decide("ready", asked)).toBe("answer");
    expect(decide("empty", asked)).toBe("answer: empty");
  });

  it("keeps the action of a draft that is held up, and says by what", () => {
    expect(decide("uploading")).toBe("send: uploading");
    expect(decide("uploading", { phase: "streaming" })).toBe(
      "queue: uploading"
    );
    expect(decide("submitting", { phase: "submitted" })).toBe("stop");
    expect(decide("submitting")).toBe("send: submitting");
  });

  it("offers only what the chat supports", () => {
    const busy = { canQueue: false, phase: "streaming" } as const;

    expect(decide("ready", busy)).toBe("stop");
    expect(decide("ready", { ...busy, canStop: false })).toBe("send: replying");
    expect(decide("ready", { canQueue: false, phase: "asking" })).toBe(
      "send: replying"
    );
  });

  it("only sends without a session", () => {
    expect(decideComposerAction(null, "ready")).toStrictEqual({
      action: "send",
      reason: null,
    });
  });
});
