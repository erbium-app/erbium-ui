// @vitest-environment jsdom
import { initialView } from "@erbium/showcase/scripted-session";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { useSessionChat } from "./client";

const options = {
  threadId: "thread",
  workspaceSlug: "workspace",
  onFinish: vi.fn<() => void>(),
};

const snapshot = {
  version: 1,
  activeRun: "run",
  view: { ...initialView, sessionId: options.threadId, seq: 4 },
};

describe("session hydration", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("accepts same-sequence replacements and ignores older history", async () => {
    const replacement = {
      ...snapshot,
      activeRun: null,
      view: { ...snapshot.view, state: "working" },
    };

    const stale = { ...snapshot, view: { ...snapshot.view, seq: 3 } };

    const frames = [replacement, stale]
      .map((value) => `data: ${JSON.stringify(value)}\n\n`)
      .join("");

    vi.stubGlobal(
      "fetch",
      vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(Response.json(snapshot))
        .mockResolvedValueOnce(new Response(frames))
    );
    const { result } = renderHook(() => useSessionChat(options));
    await waitFor(() => {
      expect(options.onFinish).toHaveBeenCalledOnce();
    });

    expect(result.current.view).toStrictEqual(replacement.view);
  });

  it("rehydrates from the host after disconnect", async () => {
    const final = {
      ...snapshot,
      activeRun: null,
      view: { ...snapshot.view, seq: 5 },
    };

    vi.stubGlobal(
      "fetch",
      vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(Response.json(snapshot))
        .mockRejectedValueOnce(new Error("Disconnected"))
        .mockResolvedValueOnce(Response.json(final))
    );
    const { result } = renderHook(() => useSessionChat(options));
    await waitFor(() => {
      expect(result.current.view.seq).toBe(5);
    });

    expect(result.current.isHydrating).toBeFalsy();
  });

  it("requests compatible history on an unsupported version", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(Response.json({ ...snapshot, version: 2 }))
    );
    const { result } = renderHook(() => useSessionChat(options));
    await waitFor(() => {
      expect(result.current.error).toContain("compatible history");
    });

    expect(result.current.view.seq).toBe(initialView.seq);
  });
});
