import { act, renderHook } from "@testing-library/react";
import { describe, it, expect } from "vite-plus/test";

import {
  collectGallery,
  matchMediaType,
  readTextPreview,
  TEXT_PREVIEW_BYTES,
  useReferenceGallery,
} from "./index";

const first = { scope: "chat", id: "a", label: "One", kind: "image" };
const second = { ...first, scope: "files" };

const read = (text: string) =>
  readTextPreview("text/plain", new TextEncoder().encode(text));

describe("file previews", () => {
  it("reads text, holds back a character cut at the end and refuses other bytes", () => {
    const bytes = new TextEncoder().encode("سلام");

    expect([
      readTextPreview("text/plain;charset=utf-8", bytes),
      readTextPreview("application/json", bytes.subarray(0, 3)),
      readTextPreview("application/pdf", bytes),
      readTextPreview("", new Uint8Array([80, 75, 0, 4])),
    ]).toStrictEqual(["سلام", "س", null, null]);
  });

  it("marks where a long text is cut, and leaves one that fits whole", () => {
    const whole = "a".repeat(TEXT_PREVIEW_BYTES);

    expect(read(whole)).toBe(whole);
    expect(read(`${whole}b`)).toBe(`${whole}…`);
  });

  it("prefers a viewer for the type over one for its family", () => {
    const viewers = { "text/*": "text", "text/csv": "table" };

    expect(
      ["text/csv", "text/plain;charset=utf-8", "application/pdf", ""].map(
        (type) => matchMediaType(viewers, type)
      )
    ).toStrictEqual(["table", "text", undefined, undefined]);
  });
});

describe("reference gallery", () => {
  it("orders by document position and merges repeated mentions within one scope", () => {
    const host = document.createElement("div");
    const a = document.createElement("button");
    const b = document.createElement("button");
    const c = document.createElement("button");
    host.append(a, b, c);

    const gallery = collectGallery(
      new Map([
        [c, first],
        [b, second],
        [a, first],
      ]),
      second,
      () => ({ status: "ready", image: { src: "photo", alt: "" } })
    );

    expect(gallery.map((entry) => entry.reference)).toStrictEqual([
      first,
      second,
    ]);
  });

  it("keeps an unavailable opener after its thumbnail unmounts", () => {
    const { result } = renderHook(useReferenceGallery);
    const button = document.createElement("button");
    let remove: (() => void) | undefined;
    act(() => {
      remove = result.current.register(button, first);
    });

    expect(result.current.triggers.size).toBe(1);

    act(() => {
      remove?.();
    });

    expect(result.current.triggers.size).toBe(0);
    expect(
      collectGallery(result.current.triggers, first, () => ({
        status: "unavailable",
      }))
    ).toMatchObject([{ reference: first }]);
  });
});
