import { describe, expect, it } from "vite-plus/test";

import { composerPhase, decideComposerAction } from "./action";
import type {
  ComposerAvailability,
  ComposerChat,
  ComposerPhase,
  ComposerSessionState,
} from "./action";

const decide = (
  availability: ComposerAvailability,
  state: Partial<ComposerSessionState> = {}
) => {
  const { action, reason } = decideComposerAction(
    {
      canQueue: true,
      canStop: true,
      held: false,
      inLine: false,
      phase: "idle",
      ...state,
    },
    availability
  );

  return reason === null ? action : `${action}: ${reason}`;
};

const phases: readonly (readonly [ComposerPhase, ComposerChat])[] = [
  ["loading", { isHydrating: true, status: { type: "busy" } }],
  [
    "asking",
    {
      permissions: [
        { action: "bash", id: "per_1", resources: [], sessionID: "ses_1" },
      ],
      status: { type: "idle" },
    },
  ],
  [
    "asking",
    {
      forms: [
        {
          fields: [{ key: "q", type: "string" }],
          id: "frm_1",
          sessionID: "ses_1",
          title: "Questions",
        },
      ],
      status: { type: "busy" },
    },
  ],
  ["busy", { status: { type: "busy" } }],
  [
    "busy",
    {
      status: {
        attempt: 2,
        message: "Overloaded",
        next: 1000,
        type: "retry",
      },
    },
  ],
  ["idle", { status: { type: "idle" } }],
];

describe(composerPhase, () => {
  it.each(phases)("reads %s", (phase, chat) => {
    expect(composerPhase(chat)).toBe(phase);
  });
});

describe(decideComposerAction, () => {
  it.each([
    ["loading", "send: loading", "send: loading"],
    ["idle", "send: empty", "send"],
    ["busy", "stop", "queue"],
    ["asking", "send: empty", "queue"],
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
    expect(decide("empty", { held: true, phase: "idle" })).toBe("resume");
    expect(decide("empty", { held: true, phase: "busy" })).toBe("stop");
  });

  it("joins the line of prompts that are about to go out", () => {
    expect(decide("ready", { inLine: true })).toBe("queue");
    expect(decide("empty", { inLine: true })).toBe("send: empty");
  });

  it("keeps the action of a draft that is held up, and says by what", () => {
    expect(decide("uploading")).toBe("send: uploading");
    expect(decide("uploading", { phase: "busy" })).toBe("queue: uploading");
    expect(decide("submitting", { phase: "busy" })).toBe("stop");
    expect(decide("submitting")).toBe("send: submitting");
  });

  it("offers only what the chat supports", () => {
    const busy = { canQueue: false, phase: "busy" } as const;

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
