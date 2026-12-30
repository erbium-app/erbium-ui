import { describe, it, expect } from "vite-plus/test";

import { density, layoutTree, sampleDomain } from "./geometry";

describe("chart geometry", () => {
  it("keeps a constant sample finite", () => {
    const { minimum, maximum } = sampleDomain([2, 2, 2]);
    const { median, points } = density([2, 2, 2], minimum, maximum);

    expect(median).toBe(2);
    expect(Math.max(...points.map((point) => point.width))).toBe(1);
  });

  it("weights convex cells by the sum of their descendants", () => {
    const cells = layoutTree(
      {
        name: "root",
        children: [
          { name: "a", children: [{ name: "sub", value: 1 }] },
          { name: "b", value: 3 },
        ],
      },
      "convex"
    );

    expect(cells.map((cell) => cell.width)).toStrictEqual([150, 450]);
  });

  it("omits zero totals", () => {
    expect(
      layoutTree({ name: "empty", children: [] }, "bubbles")
    ).toStrictEqual([]);
  });
});
