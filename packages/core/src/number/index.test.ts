import { describe, expect, it } from "vite-plus/test";

import { clamp, decimals } from "./index";

describe(clamp, () => {
  it.each([
    [-1, 0],
    [4, 4],
    [11, 10],
  ])("keeps %d within the range", (value, expected) => {
    expect(clamp(value, 0, 10)).toBe(expected);
  });
});

describe(decimals, () => {
  it.each([
    [5, 0],
    [0.25, 2],
    [-1.125, 3],
    [1e-7, 7],
    [1.5e-7, 8],
    [1e21, 0],
  ])("counts the digits of %d", (value, expected) => {
    expect(decimals(value)).toBe(expected);
  });
});
