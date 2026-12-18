import { describe, expect, it } from "vite-plus/test";

import {
  alignedScrollTop,
  clampScrollTop,
  distanceFromEnd,
  endScrollTop,
  keyDirection,
  roomFor,
  sameVisibility,
} from "./core";

const metrics = { clientHeight: 400, scrollHeight: 1000, scrollTop: 600 };

describe("scroll metrics", () => {
  it("clamps rubber band positions to the scroll range", () => {
    expect(clampScrollTop({ ...metrics, scrollTop: -30 })).toBe(0);
    expect(clampScrollTop({ ...metrics, scrollTop: 640 })).toBe(600);
  });

  it("measures the distance to the end without the reserved room", () => {
    expect(distanceFromEnd(metrics, 0)).toBe(0);
    expect(distanceFromEnd({ ...metrics, scrollTop: 300 }, 0)).toBe(300);
    // 200px of the scroll range is room reserved below an anchored turn.
    expect(distanceFromEnd({ ...metrics, scrollTop: 300 }, 200)).toBe(100);
    expect(endScrollTop(metrics, 200)).toBe(400);
  });

  it("reserves only the room a target needs", () => {
    expect(roomFor(500, { clientHeight: 400, contentHeight: 1000 })).toBe(0);
    expect(roomFor(800, { clientHeight: 400, contentHeight: 1000 })).toBe(200);
  });
});

describe(keyDirection, () => {
  it.each([
    ["ArrowUp", false, "up"],
    ["Home", false, "up"],
    [" ", true, "up"],
    [" ", false, "down"],
    ["End", false, "down"],
    ["a", false, null],
  ] as const)("reads %j with Shift %s as %s", (key, shiftKey, direction) => {
    expect(keyDirection(key, shiftKey)).toBe(direction);
  });
});

describe(alignedScrollTop, () => {
  const row = { clientHeight: 400, rowHeight: 100, rowTop: 1000 };

  it("lines a row up with either edge or the middle", () => {
    expect(alignedScrollTop({ ...row, align: "start", scrollMargin: 16 })).toBe(
      984
    );
    expect(alignedScrollTop({ ...row, align: "end", scrollMargin: 16 })).toBe(
      716
    );
    expect(alignedScrollTop({ ...row, align: "center", scrollMargin: 0 })).toBe(
      850
    );
  });
});

describe(sameVisibility, () => {
  it("compares ids in order", () => {
    const a = { currentAnchorId: "a", visibleMessageIds: ["a", "b"] };

    expect(
      sameVisibility(a, { ...a, visibleMessageIds: ["a", "b"] })
    ).toBeTruthy();
    expect(
      sameVisibility(a, { ...a, visibleMessageIds: ["b", "a"] })
    ).toBeFalsy();
  });
});
