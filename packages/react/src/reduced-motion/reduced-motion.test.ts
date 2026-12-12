import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { prefersReducedMotion } from "./core";
import { useReducedMotion } from "./index";

describe(useReducedMotion, () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("tracks changes and reads the current setting between renders", () => {
    const media = Object.assign(new EventTarget(), { matches: false });
    const matchMedia = vi.fn<(query: string) => typeof media>(() => media);
    vi.stubGlobal("matchMedia", matchMedia);
    const { result } = renderHook(() => useReducedMotion());
    expect(matchMedia).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
    expect(result.current).toBeFalsy();

    for (const matches of [true, false]) {
      media.matches = matches;
      expect(prefersReducedMotion()).toBe(matches);
      act(() => {
        media.dispatchEvent(new Event("change"));
      });
      expect(result.current).toBe(matches);
    }
  });

  it("allows motion when matchMedia is unavailable", () => {
    vi.stubGlobal("matchMedia", undefined);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBeFalsy();
    expect(prefersReducedMotion()).toBeFalsy();
  });
});
