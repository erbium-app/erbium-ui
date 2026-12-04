// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";

import { isTruncated, splitMiddle } from "./core";

const fits = {
  clientHeight: 20,
  clientWidth: 100,
  scrollHeight: 20,
  scrollWidth: 100,
  wraps: false,
};

describe(isTruncated, () => {
  it("is false when the text fits", () => {
    expect(isTruncated(fits)).toBeFalsy();
  });

  it("is true when a single line runs past the box", () => {
    expect(isTruncated({ ...fits, scrollWidth: 101 })).toBeTruthy();
  });

  it("ignores height on a single line, where tall glyphs can overflow without hiding text", () => {
    expect(isTruncated({ ...fits, scrollHeight: 26 })).toBeFalsy();
  });

  it("is true when wrapped lines run past a clamp", () => {
    expect(
      isTruncated({ ...fits, scrollHeight: 60, wraps: true })
    ).toBeTruthy();
  });

  it("tolerates a pixel of height on wrapped lines", () => {
    expect(isTruncated({ ...fits, scrollHeight: 21, wraps: true })).toBeFalsy();
  });
});

describe(splitMiddle, () => {
  it("keeps a file name's extension and the five characters before it", () => {
    expect(splitMiddle("quarterly-report-final.pdf")).toStrictEqual({
      end: "final.pdf",
      start: "quarterly-report-",
    });
  });

  it("keeps the last eight characters of other text", () => {
    expect(splitMiddle("sha-9f8e7d6c5b4a3210")).toStrictEqual({
      end: "5b4a3210",
      start: "sha-9f8e7d6c",
    });
  });

  it("keeps the given number of characters", () => {
    expect(splitMiddle("Monthly revenue report", { end: 6 })).toStrictEqual({
      end: "report",
      start: "Monthly revenue ",
    });
  });

  it("keeps whole graphemes", () => {
    const { end, start } = splitMiddle("family 👨‍👩‍👧‍👦 photo 🇮🇷", { end: 3 });

    expect([start, end]).toStrictEqual(["family 👨‍👩‍👧‍👦 phot", "o 🇮🇷"]);
  });

  it("keeps at most half, so the start has something to cut", () => {
    expect(splitMiddle("a.pdf")).toStrictEqual({ end: "df", start: "a.p" });
    expect(splitMiddle("abcdef", { end: 99 })).toStrictEqual({
      end: "def",
      start: "abc",
    });
  });

  it("keeps nothing for a zero or negative end", () => {
    expect(splitMiddle("abc", { end: -2 })).toStrictEqual({
      end: "",
      start: "abc",
    });
  });

  it("splits right-to-left text in logical order", () => {
    expect(splitMiddle("گزارش-سالانه-نهایی.pdf")).toStrictEqual({
      end: "نهایی.pdf",
      start: "گزارش-سالانه-",
    });
  });
});
