// @vitest-environment jsdom
import { setTimeout as sleep } from "node:timers/promises";

import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vite-plus/test";

import { useSimulatedReply } from "./streaming";

// React reads this flag to allow `act`; Vitest has no globals for Testing Library to set it.
Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

const reply = "One two three four.";
const quick = { delay: 1, interval: 1 };

describe(useSimulatedReply, () => {
  afterEach(cleanup);

  it("starts ready and empty", () => {
    const { result } = renderHook(() => useSimulatedReply());

    expect(result.current.status).toBe("ready");
    expect(result.current.text).toBe("");
  });

  it("streams the reply through TanStack AI's statuses, then settles", async () => {
    const { result } = renderHook(() => useSimulatedReply());

    act(() => {
      void result.current.start(reply, { delay: 1, interval: 20 });
    });

    await waitFor(() => {
      expect(result.current.status).toBe("streaming");
    });
    await waitFor(() => {
      expect(result.current.status).toBe("ready");
    });

    expect(result.current.text).toBe(reply);
  });

  it("keeps the text so far when stopped", async () => {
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

    expect(result.current.status).toBe("ready");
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
});
