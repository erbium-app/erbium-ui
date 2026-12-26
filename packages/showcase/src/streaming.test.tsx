// @vitest-environment jsdom
import { setTimeout as sleep } from "node:timers/promises";

import {
  assistantText,
  reduceSessionEvents,
} from "@erbium-ui/react/streaming-response";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vite-plus/test";

import { textScript } from "./opencode-script";
import { useSimulatedReply } from "./streaming";

// React reads this flag to allow `act`; Vitest has no globals for Testing Library to set it.
Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

const reply = "One two three four.";
const quick = { delay: 1, interval: 1 };

describe(useSimulatedReply, () => {
  afterEach(cleanup);

  it("starts idle and empty", () => {
    const { result } = renderHook(() => useSimulatedReply());

    expect(result.current.status).toStrictEqual({ type: "idle" });
    expect(result.current.text).toBe("");
  });

  it("streams OpenCode events into the reducer statuses, then settles", async () => {
    const { result } = renderHook(() => useSimulatedReply());

    act(() => {
      void result.current.start(reply, { delay: 1, interval: 20 });
    });

    await waitFor(() => {
      expect(result.current.status).toStrictEqual({ type: "busy" });
    });
    await waitFor(() => {
      expect(result.current.status).toStrictEqual({ type: "idle" });
    });

    expect(result.current.text).toBe(reply);
    // Live playback and replaying the same events give the same view.
    expect(result.current.state).toStrictEqual(
      reduceSessionEvents(
        textScript(reply, { delay: 1, interval: 20 }).map((step) => step.event)
      )
    );
  });

  it("keeps the text so far when interrupted", async () => {
    const { result } = renderHook(() => useSimulatedReply());

    act(() => {
      void result.current.start(reply, { delay: 1, interval: 30 });
    });
    await waitFor(() => {
      expect(result.current.text).not.toBe("");
    });
    act(() => {
      result.current.stop();
    });

    const kept = result.current.text;

    expect(result.current.status).toStrictEqual({ type: "idle" });
    expect(kept.length).toBeLessThan(reply.length);

    // Several tokens' worth of time later, nothing more has arrived.
    await act(async () => {
      await sleep(150);
    });

    expect(result.current.text).toBe(kept);
  });

  it("starts a second reply from empty", async () => {
    const { result } = renderHook(() => useSimulatedReply());

    await act(async () => {
      await result.current.start("First reply.", quick);
    });
    await act(async () => {
      await result.current.start("Second reply.", quick);
    });

    expect(result.current.text).toBe("Second reply.");
  });

  it("streams reasoning before the answer", async () => {
    const { result } = renderHook(() => useSimulatedReply());

    await act(async () => {
      await result.current.start("Answer.", {
        delay: 1,
        interval: 1,
        reasoning: "A thought.",
      });
    });

    expect(result.current.reasoning).toBe("A thought.");
    expect(result.current.text).toBe("Answer.");

    const assistant = result.current.state.messages.findLast(
      (message) => message.type === "assistant"
    );

    expect(
      assistant?.type === "assistant" ? assistantText(assistant) : ""
    ).toBe("Answer.");
  });
});
