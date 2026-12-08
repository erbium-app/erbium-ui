import { describe, expect, it } from "vite-plus/test";

import { createSelectionAnchor, unionRects } from "./core";

const rect = (left: number, top: number, width: number, height: number) => ({
  height,
  left,
  top,
  width,
  bottom: top + height,
  right: left + width,
  x: left,
  y: top,
});

describe(unionRects, () => {
  it("encloses every line of a selection", () => {
    expect(
      unionRects([rect(40, 0, 60, 20), rect(0, 20, 80, 20)])
    ).toStrictEqual(rect(0, 0, 100, 40));
  });

  it("leaves out empty rectangles at line ends", () => {
    expect(
      unionRects([rect(10, 0, 50, 20), rect(300, 20, 0, 0)])
    ).toStrictEqual(rect(10, 0, 50, 20));
  });

  it("keeps a caret's empty rectangle when nothing else is there", () => {
    expect(unionRects([rect(30, 10, 0, 0)])).toStrictEqual(rect(30, 10, 0, 0));
  });

  it("returns an empty rectangle without input", () => {
    expect(unionRects([])).toStrictEqual(rect(0, 0, 0, 0));
  });
});

describe(createSelectionAnchor, () => {
  it("measures again on every read", () => {
    let top = 0;
    const anchor = createSelectionAnchor(() => [rect(0, top, 10, 10)]);

    expect(anchor.getBoundingClientRect().top).toBe(0);

    top = 50;

    expect(anchor.getBoundingClientRect().top).toBe(50);
    expect(anchor.getClientRects()).toStrictEqual([rect(0, 50, 10, 10)]);
  });
});
