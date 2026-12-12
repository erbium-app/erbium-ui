import { act, render } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { StatefulButton } from "#components/stateful-button";
import { createCopyToClipboard } from "#lib/copy-to-clipboard";

describe("feedback timers", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("uses the latest success callback without extending the delay", () => {
    const first = vi.fn<(state: string) => void>();
    const last = vi.fn<(state: string) => void>();

    const button = (onStateChange: typeof first) => (
      <StatefulButton
        state="success"
        successDuration={100}
        onStateChange={onStateChange}
      >
        Save
      </StatefulButton>
    );

    const { rerender } = render(button(first));
    act(() => {
      vi.advanceTimersByTime(60);
    });
    rerender(button(last));
    act(() => {
      vi.advanceTimersByTime(40);
    });
    expect(first).not.toHaveBeenCalled();
    expect(last).toHaveBeenCalledExactlyOnceWith("idle");
  });

  it("replaces a failed copy's reset when the next write succeeds", async () => {
    const writeText = vi
      .fn<(text: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error("denied"))
      .mockResolvedValue();

    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const clipboard = createCopyToClipboard();
    await clipboard.copyToClipboard("first", { timeout: 100 });
    expect(clipboard.getSnapshot().status).toBe("error");
    vi.advanceTimersByTime(60);
    await clipboard.copyToClipboard("second", { timeout: 100 });
    vi.advanceTimersByTime(40);
    expect(clipboard.getSnapshot().status).toBe("copied");
    vi.advanceTimersByTime(60);
    expect(clipboard.getSnapshot()).toMatchObject({
      revision: 2,
      status: "idle",
    });
  });
});
