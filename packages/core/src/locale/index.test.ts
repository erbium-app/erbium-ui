// @vitest-environment node
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { formatRelativeTime, getRelativeTime } from "#relative-time/index";
import type { RelativeTimeOptions } from "#relative-time/index";

import { calendarOf, isRtlLocale } from "./index";

const day = 24 * 60 * 60 * 1000;
const now = Date.parse("2026-11-28T12:00:00Z");

const at = (offset: number, options?: RelativeTimeOptions) =>
  formatRelativeTime(now + offset, {
    locale: "en",
    now,
    timeZone: "UTC",
    ...options,
  });

/* The parts of `Intl` that Hermes 0.88 has on Android. */
const { DateTimeFormat, NumberFormat } = Intl;

describe("an engine with little of Intl", () => {
  beforeEach(() => {
    vi.stubGlobal("Intl", { DateTimeFormat, NumberFormat });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("knows the direction and calendar of a locale", () => {
    expect(
      ["fa-IR", "he", "az-Arab", "en", "ar-Latn"].map(isRtlLocale)
    ).toStrictEqual([true, true, true, false, false]);
    expect(calendarOf("fa-IR")).toBe("persian");
    expect(calendarOf("fa-u-ca-gregory")).toBe("gregory");
  });

  it("words English by itself", () => {
    expect([
      at(0),
      at(-3 * 60 * 60 * 1000),
      at(3 * 60 * 60 * 1000),
      at(-day),
      at(day),
      at(-day, { numeric: "always" }),
      at(-(2 * day + 3_600_000), { maxUnits: 2 }),
      at(2 * day + 3_600_000, { format: "duration", maxUnits: 2 }),
    ]).toStrictEqual([
      "just now",
      "3 hours ago",
      "in 3 hours",
      "yesterday",
      "tomorrow",
      "1 day ago",
      "2 days, 1 hour ago",
      "2 days, 1 hour",
    ]);
  });

  it("takes other languages from labels, and writes the date without them", () => {
    const german = {
      locale: "de",
      labels: { past: (text: string) => `vor ${text}` },
    };

    expect(at(-3 * 60 * 60 * 1000, german)).toBe("vor 3 Stunden");
    expect(
      getRelativeTime(now - day, { now, locale: "de", timeZone: "UTC" })
    ).toMatchObject({ absolute: true, text: "27.11.2026" });
  });
});
