import { describe, expect, it } from "vite-plus/test";

import { getActiveEntry, getEntryLevels } from "./core";

describe(getActiveEntry, () => {
  const positions = [
    { id: "first", offset: -200 },
    { id: "second", offset: -100 },
    { id: "last", offset: 80 },
  ];

  it("keeps the section being read between headings and selects the last at the scroll end", () => {
    expect(getActiveEntry(positions)).toBe("second");
    expect(getActiveEntry(positions, true)).toBe("last");
    expect(getActiveEntry(positions, true, 60)).toBe("second");
    expect(getActiveEntry([])).toBeNull();
  });

  it("selects the first entry before any has reached the line", () => {
    expect(getActiveEntry([{ id: "first", offset: 40 }])).toBe("first");
  });

  it("selects the unmounted entry above the first mounted one", () => {
    expect(
      getActiveEntry([
        { id: "first", offset: null },
        { id: "second", offset: null },
        { id: "third", offset: 300 },
      ])
    ).toBe("second");
  });
});

const levels = (...depths: (number | undefined)[]) =>
  getEntryLevels(depths.map((depth) => ({ depth })));

describe(getEntryLevels, () => {
  it("starts at zero whatever the first heading level is", () => {
    expect(levels(2, 3, 3, 2)).toStrictEqual([0, 1, 1, 0]);
  });

  it("nests a skipped heading level one step", () => {
    expect(levels(2, 4, 3, 2)).toStrictEqual([0, 1, 1, 0]);
  });

  it("keeps entries without a depth at the top, with nothing nested under them", () => {
    expect(levels(undefined, 2, 3, undefined)).toStrictEqual([0, 0, 1, 0]);
  });
});
