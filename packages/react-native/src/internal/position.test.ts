import { describe, expect, it } from "@jest/globals";

import { getPosition } from "./position";

const base = {
  align: "start",
  alignOffset: 0,
  anchor: { height: 40, width: 100, x: 50, y: 300 },
  direction: "ltr",
  padding: { bottom: 8, left: 8, right: 8, top: 8 },
  popup: { height: 200, width: 160 },
  side: "bottom",
  sideOffset: 4,
  viewport: { height: 800, width: 400 },
} as const;

describe(getPosition, () => {
  it("places the popup below its anchor, offset by the gap", () => {
    expect(getPosition(base)).toMatchObject({ side: "bottom", x: 50, y: 344 });
  });

  it("flips above when there is no room below, without covering the anchor", () => {
    const anchor = { ...base.anchor, y: 700 };
    const { side, y } = getPosition({ ...base, anchor });

    expect(side).toBe("top");
    expect(y + base.popup.height).toBeLessThanOrEqual(anchor.y);
  });

  it("stays on the preferred side when the other has even less room", () => {
    const popup = { height: 790, width: 160 };
    const { availableHeight, side } = getPosition({ ...base, popup });

    expect(side).toBe("bottom");
    expect(availableHeight).toBe(800 - 8 - 340 - 4);
  });

  it("shifts along the anchor to stay on screen", () => {
    const anchor = { ...base.anchor, width: 40, x: 350 };

    expect(getPosition({ ...base, anchor }).x).toBe(400 - 8 - 160);
  });

  it("aligns to the end of the line in both directions", () => {
    expect(
      getPosition({ ...base, anchor: { ...base.anchor, x: 200 }, align: "end" })
        .x
    ).toBe(140);
    expect(getPosition({ ...base, align: "end", direction: "rtl" }).x).toBe(50);
  });

  it("starts from the right edge in right-to-left text", () => {
    const anchor = { ...base.anchor, x: 200 };

    expect(getPosition({ ...base, anchor, direction: "rtl" }).x).toBe(140);
  });

  it("resolves logical sides by direction", () => {
    const anchor = { ...base.anchor, x: 180, width: 40 };
    const popup = { height: 100, width: 100 };
    const options = { ...base, anchor, popup, side: "inline-end" } as const;

    expect(getPosition(options).side).toBe("right");
    expect(getPosition({ ...options, direction: "rtl" }).side).toBe("left");
  });

  it("fits a popup larger than the screen between the edges", () => {
    const position = getPosition({
      ...base,
      popup: { height: 2000, width: 2000 },
    });

    expect(position).toMatchObject({ x: 8, y: 8, availableWidth: 384 });
  });
});
