// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";

import { addTags, isListPaste, splitDraft, splitPaste } from "./core";

const lowercase = (text: string) => text.trim().toLowerCase();

describe(splitDraft, () => {
  it("keeps typed text without a delimiter as the draft", () => {
    expect(splitDraft("react")).toStrictEqual({
      candidates: [],
      draft: "react",
    });
  });

  it("finishes every piece before the last delimiter", () => {
    expect(splitDraft("react,vue,sv")).toStrictEqual({
      candidates: ["react", "vue"],
      draft: "sv",
    });
  });

  it("splits on any of several delimiters, including words", () => {
    expect(splitDraft("a;b and c ", [";", " and ", " "])).toStrictEqual({
      candidates: ["a", "b", "c"],
      draft: "",
    });
  });

  it("escapes delimiters that mean something in a pattern", () => {
    expect(splitDraft("a|b.c", ["|", "."]).candidates).toStrictEqual([
      "a",
      "b",
    ]);
  });
});

describe(splitPaste, () => {
  it("splits on the delimiters, line breaks and tabs", () => {
    expect(splitPaste("a, b\r\nc\td\ne")).toStrictEqual([
      "a",
      " b",
      "c",
      "d",
      "e",
    ]);
  });
});

describe(isListPaste, () => {
  it("is false for a single value, which pastes as text", () => {
    expect(isListPaste("design system")).toBeFalsy();
  });

  it("is true for a list", () => {
    expect(isListPaste("a, b")).toBeTruthy();
    expect(isListPaste("a\nb")).toBeTruthy();
    expect(isListPaste("a b", [" "])).toBeTruthy();
  });
});

describe(addTags, () => {
  it("trims and adds candidates, skipping empty ones", () => {
    expect(addTags(["a"], [" b ", "", "  "], "paste")).toStrictEqual({
      added: ["b"],
      rejected: [],
      value: ["a", "b"],
    });
  });

  it("rejects duplicates, including ones earlier in the same batch", () => {
    const result = addTags(["a"], ["a", "b", "b"], "paste");

    expect(result.value).toStrictEqual(["a", "b"]);
    expect(result.rejected).toStrictEqual([
      { reason: "duplicate", source: "paste", tag: "a", text: "a" },
      { reason: "duplicate", source: "paste", tag: "b", text: "b" },
    ]);
  });

  it("keeps duplicates when allowed", () => {
    expect(
      addTags(["lint"], ["lint"], "enter", { allowDuplicates: true }).value
    ).toStrictEqual(["lint", "lint"]);
  });

  it("stops at max", () => {
    const result = addTags(["a"], ["b", "c"], "paste", { max: 2 });

    expect(result.value).toStrictEqual(["a", "b"]);
    expect(result.rejected[0]?.reason).toBe("max");
  });

  it("normalizes before checking", () => {
    expect(
      addTags(["react"], ["React", "Vue"], "paste", { normalize: lowercase })
    ).toMatchObject({ added: ["vue"], value: ["react", "vue"] });
  });

  it("validates with the tags before the candidate", () => {
    const seen: string[][] = [];

    const result = addTags(["a@x.io"], ["b@x.io", "nope"], "paste", {
      validate: (tag, value) => {
        seen.push([...value]);

        return tag.includes("@");
      },
    });

    expect(result.value).toStrictEqual(["a@x.io", "b@x.io"]);
    expect(result.rejected[0]).toMatchObject({
      reason: "invalid",
      tag: "nope",
    });
    expect(seen).toStrictEqual([["a@x.io"], ["a@x.io", "b@x.io"]]);
  });
});
