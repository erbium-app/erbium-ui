// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";

import {
  advanceAutoplayProgress,
  AUTOPLAY_MAX_FRAME_MS,
  clampCarouselValue,
  getAutoplayTarget,
  getCarouselKeyAction,
  getCarouselTarget,
  getDefaultAnnouncement,
  getDefaultSlideLabel,
  isUserReason,
} from "./core";

const key = (name: string, modifiers: Partial<KeyboardEvent> = {}) => ({
  altKey: false,
  ctrlKey: false,
  key: name,
  metaKey: false,
  shiftKey: false,
  ...modifiers,
});

const ltr = { direction: "ltr", orientation: "horizontal" } as const;
const rtl = { direction: "rtl", orientation: "horizontal" } as const;
const vertical = { direction: "rtl", orientation: "vertical" } as const;

describe(getCarouselKeyAction, () => {
  it("follows the reading direction across", () => {
    expect(getCarouselKeyAction(key("ArrowRight"), ltr)).toBe("next");
    expect(getCarouselKeyAction(key("ArrowLeft"), ltr)).toBe("previous");
    expect(getCarouselKeyAction(key("ArrowLeft"), rtl)).toBe("next");
    expect(getCarouselKeyAction(key("ArrowRight"), rtl)).toBe("previous");
  });

  it("runs top to bottom down, whatever the direction", () => {
    expect(getCarouselKeyAction(key("ArrowDown"), vertical)).toBe("next");
    expect(getCarouselKeyAction(key("ArrowUp"), vertical)).toBe("previous");
    expect(getCarouselKeyAction(key("ArrowLeft"), vertical)).toBeNull();
  });

  it("goes to the ends with Home and End", () => {
    expect(getCarouselKeyAction(key("Home"), ltr)).toBe("first");
    expect(getCarouselKeyAction(key("End"), ltr)).toBe("last");
  });

  it("leaves chords to the browser", () => {
    expect(
      getCarouselKeyAction(key("ArrowLeft", { altKey: true }), ltr)
    ).toBeNull();
    expect(
      getCarouselKeyAction(key("ArrowRight", { shiftKey: true }), ltr)
    ).toBeNull();
    expect(getCarouselKeyAction(key("a"), ltr)).toBeNull();
  });
});

describe(getCarouselTarget, () => {
  const middle = { canNext: true, canPrevious: true, count: 5, value: 2 };

  it("steps one position", () => {
    expect(getCarouselTarget("next", middle)).toBe(3);
    expect(getCarouselTarget("previous", middle)).toBe(1);
    expect(getCarouselTarget("first", middle)).toBe(0);
    expect(getCarouselTarget("last", middle)).toBe(4);
  });

  it("goes nowhere past an end the engine cannot leave", () => {
    const last = { canNext: false, canPrevious: true, count: 5, value: 4 };

    expect(getCarouselTarget("next", last)).toBeNull();
    expect(getCarouselTarget("last", last)).toBeNull();
  });

  it("wraps when the engine loops", () => {
    expect(getCarouselTarget("next", { ...middle, value: 4 })).toBe(0);
    expect(getCarouselTarget("previous", { ...middle, value: 0 })).toBe(4);
  });

  it("goes nowhere without positions", () => {
    expect(
      getCarouselTarget("first", {
        canNext: false,
        canPrevious: false,
        count: 0,
        value: 0,
      })
    ).toBeNull();
  });
});

describe(getAutoplayTarget, () => {
  it("stops at the end of a carousel that does not loop", () => {
    expect(
      getAutoplayTarget({
        canNext: false,
        canPrevious: true,
        count: 3,
        value: 2,
      })
    ).toBeNull();
  });

  it("wraps when the carousel loops", () => {
    expect(
      getAutoplayTarget({
        canNext: true,
        canPrevious: true,
        count: 3,
        value: 2,
      })
    ).toBe(0);
  });
});

describe(clampCarouselValue, () => {
  it("keeps a value inside the positions", () => {
    expect(clampCarouselValue(7, 3)).toBe(2);
    expect(clampCarouselValue(-1, 3)).toBe(0);
    expect(clampCarouselValue(1.6, 3)).toBe(1);
  });

  it("leaves the value alone before there are positions", () => {
    expect(clampCarouselValue(4, 0)).toBe(4);
  });
});

describe(advanceAutoplayProgress, () => {
  it("fills over the duration", () => {
    expect(advanceAutoplayProgress(0, 50, 200)).toStrictEqual({
      done: false,
      progress: 0.25,
    });
    expect(advanceAutoplayProgress(0.9, 50, 200)).toStrictEqual({
      done: true,
      progress: 1,
    });
  });

  it("ignores a stalled frame", () => {
    expect(
      advanceAutoplayProgress(0.5, AUTOPLAY_MAX_FRAME_MS, 4000)
    ).toStrictEqual({ done: false, progress: 0.5 });
  });
});

describe("reasons and wording", () => {
  it("counts moves by a person", () => {
    expect(isUserReason("drag")).toBeTruthy();
    expect(isUserReason("focus")).toBeTruthy();
    expect(isUserReason("autoplay")).toBeFalsy();
    expect(isUserReason("imperative")).toBeFalsy();
  });

  it("words slides and moves from one", () => {
    expect(getDefaultSlideLabel(0, 5)).toBe("1 of 5");
    expect(getDefaultAnnouncement(1, 5)).toBe("Slide 2 of 5");
  });
});
