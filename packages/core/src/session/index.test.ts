import { describe, expect, it } from "vite-plus/test";

import { traceText } from "./index";
import type { FutureTag } from "./language";

const isFuture = (tag: string): tag is FutureTag => tag === "Diagram";

describe(traceText, () => {
  it("keeps unfamiliar trace content private before and after settlement", () => {
    const futureTag = "Diagram";

    if (!isFuture(futureTag)) {
      throw new Error("Expected an unfamiliar item");
    }

    const row = {
      attemptId: "a",
      itemId: "i",
      kind: "Diagram",
      status: "unknown",
    } as const;

    expect(traceText(row)).toBe("Unknown item");
    expect(
      traceText({
        ...row,
        item: { _tag: futureTag, id: "i", text: "private" },
      })
    ).toBe("Unknown item");
  });
});
