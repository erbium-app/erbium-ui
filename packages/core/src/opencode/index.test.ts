/* oxlint-disable vitest/max-expects, anti-slop/no-unknown-parameters, anti-slop/require-safety-comment-for-type-assertion, anti-slop/no-object-parameters, sonarjs/no-undefined-assignment, unicorn/no-array-reduce, typescript/no-non-null-assertion, typescript/no-unsafe-type-assertion, typescript/no-unnecessary-type-parameters -- a table-driven reducer test builds partial OpenCode events and checks many fields per case. */
import type { OpenCodeEvent, SessionMessageAssistant } from "@opencode/client";
import { describe, expect, it } from "vite-plus/test";

import {
  applySessionEvent,
  assistantText,
  initialSessionState,
  isResponseBusy,
  isResponsePending,
  isResponseReconnecting,
  reduceSessionEvents,
  sessionMessageText,
  toolContentText,
} from "./index";

// A test event only needs the fields the reducer reads; the envelope's ids are branded at the
// generated client's type level.
const event = <Event extends OpenCodeEvent>(value: object) =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a partial event for the reducer.
  value as Event;

const assistantOf = (events: readonly OpenCodeEvent[]) =>
  reduceSessionEvents(events).messages.find(
    (message): message is SessionMessageAssistant =>
      message.type === "assistant"
  );

describe("response status", () => {
  it("treats busy and retrying sessions as working", () => {
    expect(isResponseBusy({ type: "busy" })).toBeTruthy();
    expect(
      isResponseBusy({
        attempt: 2,
        message: "Overloaded",
        next: 2000,
        type: "retry",
      })
    ).toBeTruthy();
    expect(isResponseBusy({ type: "idle" })).toBeFalsy();
    expect(isResponseReconnecting("reconnecting")).toBeTruthy();
    expect(isResponseReconnecting("connected")).toBeFalsy();
  });

  it("waits only while there is no text yet", () => {
    expect(isResponsePending({ type: "busy" }, "")).toBeTruthy();
    expect(isResponsePending({ type: "busy" }, " \n")).toBeTruthy();
    expect(isResponsePending({ type: "busy" }, "Hi")).toBeFalsy();
    expect(isResponsePending({ type: "idle" }, "")).toBeFalsy();
  });
});

describe(applySessionEvent, () => {
  it("streams text and reasoning, then settles the step and execution", () => {
    const events = [
      event({
        created: 1,
        data: { sessionID: "ses_1" },
        id: "evt_start",
        type: "session.execution.started",
      }),
      event({
        created: 2,
        data: {
          agent: "build",
          assistantMessageID: "msg_1",
          credentialID: undefined,
          model: { id: "gpt-5", providerID: "openai" },
          sessionID: "ses_1",
          started: 2,
        },
        id: "evt_step",
        type: "session.step.started",
      }),
      event({
        created: 3,
        data: {
          assistantMessageID: "msg_1",
          ordinal: 0,
          sessionID: "ses_1",
        },
        id: "evt_r_start",
        type: "session.reasoning.started",
      }),
      event({
        data: {
          assistantMessageID: "msg_1",
          delta: "Look ",
          ordinal: 0,
          sessionID: "ses_1",
        },
        id: "evt_r_delta",
        type: "session.reasoning.delta",
      }),
      event({
        data: {
          assistantMessageID: "msg_1",
          delta: "first.",
          ordinal: 0,
          sessionID: "ses_1",
        },
        id: "evt_r_delta_2",
        type: "session.reasoning.delta",
      }),
      event({
        created: 4,
        data: {
          assistantMessageID: "msg_1",
          ordinal: 0,
          sessionID: "ses_1",
          text: "Look first.",
        },
        id: "evt_r_end",
        type: "session.reasoning.ended",
      }),
      event({
        created: 5,
        data: {
          assistantMessageID: "msg_1",
          ordinal: 0,
          sessionID: "ses_1",
        },
        id: "evt_t_start",
        type: "session.text.started",
      }),
      event({
        data: {
          assistantMessageID: "msg_1",
          delta: "Hello",
          ordinal: 0,
          sessionID: "ses_1",
        },
        id: "evt_t_delta",
        type: "session.text.delta",
      }),
      event({
        created: 6,
        data: {
          assistantMessageID: "msg_1",
          ordinal: 0,
          sessionID: "ses_1",
          text: "Hello world",
        },
        id: "evt_t_end",
        type: "session.text.ended",
      }),
      event({
        created: 7,
        data: {
          assistantMessageID: "msg_1",
          cost: 0.25,
          finish: "stop",
          sessionID: "ses_1",
          tokens: {
            cache: { read: 0, write: 0 },
            input: 10,
            output: 2,
            reasoning: 3,
          },
        },
        id: "evt_step_end",
        type: "session.step.ended",
      }),
      event({
        created: 8,
        data: { sessionID: "ses_1" },
        id: "evt_done",
        type: "session.execution.succeeded",
      }),
    ] as const;

    const state = reduceSessionEvents(events);
    const assistant = assistantOf(events);

    expect(state.status).toStrictEqual({ type: "idle" });
    expect(assistant?.content).toStrictEqual([
      {
        text: "Look first.",
        time: { completed: 4, created: 3 },
        type: "reasoning",
      },
      { text: "Hello world", type: "text" },
    ]);
    expect(assistant?.cost).toBe(0.25);
    expect(assistant?.time.completed).toBe(7);
    expect(assistantText(assistant!)).toBe("Hello world");
    expect(sessionMessageText(assistant!)).toBe("Hello world");
    expect(state.messages.at(-1)?.type).toBe("idle");
    expect(state.messages.at(-1)).toMatchObject({ outcome: "succeeded" });
  });

  it("follows a tool through partial input, progress, success and error", () => {
    const base = [
      event({
        created: 1,
        data: {
          agent: "build",
          assistantMessageID: "msg_1",
          credentialID: undefined,
          model: { id: "m", providerID: "p" },
          sessionID: "ses_1",
          started: 1,
        },
        id: "evt_step",
        type: "session.step.started",
      }),
    ];

    const running = reduceSessionEvents([
      ...base,
      event({
        created: 2,
        data: {
          assistantMessageID: "msg_1",
          id: "call_1",
          name: "read",
          sessionID: "ses_1",
        },
        id: "evt_input",
        type: "session.tool.input.started",
      }),
      event({
        data: {
          assistantMessageID: "msg_1",
          delta: '{"path":"a',
          id: "call_1",
          sessionID: "ses_1",
        },
        id: "evt_delta",
        type: "session.tool.input.delta",
      }),
    ]).messages.at(-1) as SessionMessageAssistant;

    expect(running.content[0]).toMatchObject({
      state: { input: '{"path":"a', status: "streaming" },
      type: "tool",
    });

    const called = reduceSessionEvents([
      ...base,
      event({
        created: 2,
        data: {
          assistantMessageID: "msg_1",
          id: "call_1",
          name: "read",
          sessionID: "ses_1",
        },
        id: "evt_input",
        type: "session.tool.input.started",
      }),
      event({
        created: 3,
        data: {
          assistantMessageID: "msg_1",
          executed: true,
          id: "call_1",
          input: { path: "a.ts" },
          sessionID: "ses_1",
        },
        id: "evt_called",
        type: "session.tool.called",
      }),
      event({
        data: {
          assistantMessageID: "msg_1",
          id: "call_1",
          metadata: { lines: 12 },
          sessionID: "ses_1",
        },
        id: "evt_progress",
        type: "session.tool.progress",
      }),
    ]).messages.at(-1) as SessionMessageAssistant;

    expect(called.content[0]).toMatchObject({
      executed: true,
      state: {
        input: { path: "a.ts" },
        metadata: { lines: 12 },
        status: "running",
      },
    });

    const completed = reduceSessionEvents([
      ...base,
      event({
        created: 2,
        data: {
          assistantMessageID: "msg_1",
          id: "call_1",
          name: "read",
          sessionID: "ses_1",
        },
        id: "evt_input",
        type: "session.tool.input.started",
      }),
      event({
        created: 3,
        data: {
          assistantMessageID: "msg_1",
          executed: true,
          id: "call_1",
          input: { path: "a.ts" },
          sessionID: "ses_1",
        },
        id: "evt_called",
        type: "session.tool.called",
      }),
      event({
        created: 4,
        data: {
          assistantMessageID: "msg_1",
          content: [{ text: "ok", type: "text" }],
          executed: true,
          id: "call_1",
          sessionID: "ses_1",
        },
        id: "evt_success",
        type: "session.tool.success",
      }),
    ]).messages.at(-1) as SessionMessageAssistant;

    expect(completed.content[0]).toMatchObject({
      state: { content: [{ text: "ok", type: "text" }], status: "completed" },
    });
    expect(
      completed.content[0]?.type === "tool" &&
        completed.content[0].state.status === "completed"
        ? toolContentText(completed.content[0].state.content)
        : ""
    ).toBe("ok");

    const failed = reduceSessionEvents([
      ...base,
      event({
        created: 2,
        data: {
          assistantMessageID: "msg_1",
          id: "call_1",
          name: "read",
          sessionID: "ses_1",
        },
        id: "evt_input",
        type: "session.tool.input.started",
      }),
      event({
        created: 3,
        data: {
          assistantMessageID: "msg_1",
          error: { message: "No such file", type: "FileNotFound" },
          executed: false,
          id: "call_1",
          sessionID: "ses_1",
        },
        id: "evt_failed",
        type: "session.tool.failed",
      }),
    ]).messages.at(-1) as SessionMessageAssistant;

    expect(failed.content[0]).toMatchObject({
      state: { error: { message: "No such file" }, status: "error" },
    });
  });

  it("records retry, permissions, forms, inbox, compaction and revert", () => {
    const withMessages = [
      event({
        created: 1,
        data: {
          agent: "build",
          assistantMessageID: "msg_1",
          credentialID: undefined,
          model: { id: "m", providerID: "p" },
          sessionID: "ses_1",
          started: 1,
        },
        id: "evt_step",
        type: "session.step.started",
      }),
      event({
        created: 2,
        data: {
          assistantMessageID: "msg_1",
          attempt: 2,
          at: 5000,
          error: { message: "Overloaded", type: "ProviderError" },
          sessionID: "ses_1",
        },
        id: "evt_retry",
        type: "session.retry.scheduled",
      }),
      event({
        created: 3,
        data: {
          action: "bash",
          id: "per_1",
          resources: ["rm -rf dist"],
          sessionID: "ses_1",
        },
        id: "evt_permission",
        type: "permission.asked",
      }),
      event({
        created: 4,
        data: {
          form: {
            fields: [
              {
                key: "q0",
                options: [{ label: "Keep", value: "keep" }],
                required: true,
                type: "string",
              },
            ],
            id: "frm_1",
            sessionID: "ses_1",
            title: "Questions",
          },
        },
        id: "evt_form",
        type: "form.created",
      }),
      event({
        created: 5,
        data: {
          inboxID: "msg_2",
          item: {
            delivery: "queue",
            payload: { text: "Next" },
            type: "user",
          },
          sessionID: "ses_1",
        },
        id: "evt_inbox",
        type: "session.inbox.enqueued",
      }),
      event({
        created: 6,
        data: {
          reason: "auto",
          sessionID: "ses_1",
        },
        id: "evt_comp_start",
        type: "session.compaction.started",
      }),
    ] as const;

    let state = reduceSessionEvents(withMessages);

    expect(state.status).toStrictEqual({
      attempt: 2,
      message: "Overloaded",
      next: 5000,
      type: "retry",
    });
    expect(state.permissions).toHaveLength(1);
    expect(state.forms).toHaveLength(1);
    expect(state.inbox).toHaveLength(1);
    expect(
      state.messages.some(
        (message) => message.type === "user" && message.text === "Next"
      )
    ).toBeTruthy();
    expect(state.messages.at(-1)).toMatchObject({
      status: "running",
      type: "compaction",
    });

    state = applySessionEvent(
      state,
      event({
        created: 7,
        data: { answer: {}, id: "frm_1", sessionID: "ses_1" },
        id: "evt_form_replied",
        type: "form.replied",
      })
    );
    state = applySessionEvent(
      state,
      event({
        created: 8,
        data: { reply: "always", requestID: "per_1", sessionID: "ses_1" },
        id: "evt_permission_replied",
        type: "permission.replied",
      })
    );
    state = applySessionEvent(
      state,
      event({
        created: 9,
        data: {
          cost: 0.1,
          reason: "auto",
          sessionID: "ses_1",
          text: "Summary",
          tokens: {
            cache: { read: 0, write: 0 },
            input: 1,
            output: 1,
            reasoning: 0,
          },
        },
        id: "evt_comp_end",
        type: "session.compaction.ended",
      })
    );
    state = applySessionEvent(
      state,
      event({
        data: { sessionID: "ses_1", status: { type: "idle" } },
        id: "evt_status",
        type: "session.status",
      })
    );

    expect(state.forms).toStrictEqual([]);
    expect(state.permissions).toStrictEqual([]);
    expect(state.messages.at(-1)).toMatchObject({
      status: "completed",
      summary: "Summary",
      type: "compaction",
    });
    expect(state.status).toStrictEqual({ type: "idle" });

    const reverted = applySessionEvent(
      state,
      event({
        created: 10,
        data: { revert: { messageID: "msg_2" }, sessionID: "ses_1" },
        id: "evt_revert",
        type: "session.revert.staged",
      })
    );

    expect(reverted.revert).toStrictEqual({ messageID: "msg_2" });
  });

  it("gives the same view from a live stream and a replayed list", () => {
    const events = [
      event({
        created: 1,
        data: {
          sessionID: "ses_1",
          status: { type: "busy" },
        },
        id: "evt_status_busy",
        type: "session.status",
      }),
      event({
        created: 2,
        data: {
          agent: "build",
          assistantMessageID: "msg_1",
          credentialID: undefined,
          model: { id: "m", providerID: "p" },
          sessionID: "ses_1",
          started: 2,
        },
        id: "evt_step",
        type: "session.step.started",
      }),
      event({
        created: 3,
        data: {
          assistantMessageID: "msg_1",
          ordinal: 0,
          sessionID: "ses_1",
        },
        id: "evt_t",
        type: "session.text.started",
      }),
      event({
        data: {
          assistantMessageID: "msg_1",
          delta: "Hi",
          ordinal: 0,
          sessionID: "ses_1",
        },
        id: "evt_d",
        type: "session.text.delta",
      }),
    ] as const;

    const live = events.reduce(applySessionEvent, initialSessionState);
    const replayed = reduceSessionEvents(events);

    expect(live).toStrictEqual(replayed);
  });
});
