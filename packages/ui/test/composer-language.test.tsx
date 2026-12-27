import type { SessionComposerOptions } from "@erbium-ui/react/composer";
import { useSessionComposer } from "@erbium-ui/react/composer";
import { sessionControl } from "@erbium-ui/react/session";
import { act, renderHook, render, screen } from "@testing-library/react";
import { expect, describe, it, vi } from "vite-plus/test";

import { TraceItem } from "#blocks/trace";

const capabilities = {
  steer: true,
  interrupt: true,
  questions: true,
  approvals: true,
  images: true,
  tools: true,
  streaming: true,
  resume: true,
  nativeFork: true,
  history: [],
  models: [],
};

const turn = {
  id: "t",
  sessionId: "s",
  commandId: "c",
  attemptId: "a",
  target: { agentId: "agent", hostId: "host", revision: 1 },
};

describe("session contract", () => {
  it("passes session actions directly and refuses stale answers", async () => {
    const onAction = vi.fn<SessionComposerOptions["onAction"]>();

    const options = {
      capabilities,
      onAction,
      onError: vi.fn<SessionComposerOptions["onError"]>(),
    };

    const { result } = renderHook(() =>
      useSessionComposer({
        ...options,
        view: { state: "working", questions: [], turn },
      })
    );

    act(() => {
      result.current.stop();
    });
    await Promise.resolve();

    expect(onAction).toHaveBeenCalledWith(
      { _tag: "Control", turnId: "t", control: { _tag: "Interrupt" } },
      expect.any(String)
    );
    expect(
      sessionControl(
        {
          capabilities,
          view: { state: "waitingForPerson", questions: [], turn },
        },
        { _tag: "Reply", questionId: "closed", text: "yes" }
      )
    ).toBeNull();
  });

  it("displays unknown items without exposing previews", () => {
    render(
      <TraceItem
        row={{
          kind: "Opaque",
          status: "incomplete",
          itemId: "i",
          attemptId: "a",
        }}
      />
    );

    expect(screen.getByText("Unknown item")).toBeTruthy();
    expect(screen.getByText("incomplete")).toBeTruthy();
  });

  it("keeps a parent's input out of the person's controls", () => {
    expect(
      sessionControl(
        {
          capabilities,
          view: {
            turn,
            state: "waitingForPerson",
            questions: [
              {
                _tag: "Input",
                audience: "parent",
                id: "child",
                prompt: "Next?",
                choices: [],
              },
            ],
          },
        },
        { _tag: "Reply", questionId: "child", text: "yes" }
      )
    ).toBeNull();
  });

  it("holds delivery until the host has hydrated the session", () => {
    const { result } = renderHook(() =>
      useSessionComposer({
        capabilities,
        view: { state: "finished", questions: [] },
        isHydrating: true,
        onAction: vi.fn<SessionComposerOptions["onAction"]>(),
        onError: vi.fn<SessionComposerOptions["onError"]>(),
      })
    );

    expect(result.current.phase).toBe("loading");
  });
});
