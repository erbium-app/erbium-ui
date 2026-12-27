// @vitest-environment jsdom
import { setTimeout as sleep } from "node:timers/promises";

import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vite-plus/test";

import { replyScript } from "./scripted-session";
import { useSimulatedReply } from "./streaming";

// React reads this flag to allow `act`; Vitest has no globals for Testing Library to set it.
Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

const reply = "One two three four.";
const quick = { delay: 1, interval: 1 };

describe(useSimulatedReply, () => {
  afterEach(cleanup);

  it("starts idle and empty", () => {
    const { result } = renderHook(() => useSimulatedReply());

    expect(result.current.view.state).toBe("finished");
    expect(result.current.text).toBe("");
  });

  it("plays snapshots, then settles", async () => {
    const { result } = renderHook(() => useSimulatedReply());

    act(() => {
      result.current.start(reply, { delay: 1, interval: 20 });
    });

    await waitFor(() => {
      expect(result.current.view.state).toBe("working");
    });
    await waitFor(() => {
      expect(result.current.view.state).toBe("finished");
    });

    expect(result.current.text).toBe(reply);
    // Live playback and replaying the same snapshots give the same view.
    expect(result.current.view).toStrictEqual(replyScript(reply).at(-1)?.view);
  });

  it("keeps the text so far when interrupted", async () => {
    const { result } = renderHook(() => useSimulatedReply());

    act(() => {
      result.current.start(reply, { delay: 1, interval: 30 });
    });
    await waitFor(() => {
      expect(result.current.text).not.toBe("");
    });
    act(() => {
      result.current.stop();
    });

    const kept = result.current.text;

    expect(result.current.view.state).toBe("stopped");
    expect(result.current.row?.status).toBe("incomplete");
    expect(kept.length).toBeLessThan(reply.length);

    // Several tokens' worth of time later, nothing more has arrived.
    await act(async () => {
      await sleep(150);
    });

    expect(result.current.text).toBe(kept);
  });

  it("starts a second reply from empty", async () => {
    const { result } = renderHook(() => useSimulatedReply());

    act(() => {
      result.current.start("First reply.", quick);
    });
    await waitFor(() => {
      expect(result.current.text).toBe("First reply.");
    });
    act(() => {
      result.current.start("Second reply.", quick);
    });

    await waitFor(() => {
      expect(result.current.text).toBe("Second reply.");
    });

    expect(result.current.text).toBe("Second reply.");
  });

  it("streams reasoning before the answer", async () => {
    const { result } = renderHook(() => useSimulatedReply());

    act(() => {
      result.current.start("Answer.", {
        delay: 1,
        interval: 1,
        reasoning: "A thought.",
      });
    });

    await waitFor(() => {
      expect(result.current.text).toBe("Answer.");
    });

    expect(result.current.reasoning).toBe("A thought.");
    expect(result.current.text).toBe("Answer.");

    expect(result.current.row?.item).toMatchObject({
      _tag: "Text",
      text: "Answer.",
    });
  });
});
