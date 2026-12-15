import { act, renderHook } from "@testing-library/react";
import { describe, it, expect } from "vite-plus/test";

import { useReferenceGallery, collectGallery } from "./index";

const first = { scope: "chat", id: "a", label: "One", kind: "image" };
const second = { ...first, scope: "files" };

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
