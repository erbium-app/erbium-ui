// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";

import { addTags, PASTE_SEPARATORS, splitTags } from "./index";

const lowercase = (text: string) => text.trim().toLowerCase();

describe(splitTags, () => {
  it("keeps text without a separator whole", () => {
    expect(splitTags("react", [","])).toStrictEqual(["react"]);
  });

  it("keeps the text after the last separator as the last piece", () => {
    expect(splitTags("react,vue,sv", [","])).toStrictEqual([
      "react",
      "vue",
      "sv",
    ]);
    expect(splitTags("react,", [","])).toStrictEqual(["react", ""]);
  });

  it("splits on any of several separators, including words", () => {
    expect(splitTags("a;b and c ", [";", " and ", " "])).toStrictEqual([
      "a",
      "b",
      "c",
      "",
    ]);
  });

  it("escapes separators that mean something in a pattern", () => {
    expect(splitTags("a|b.c", ["|", "."])).toStrictEqual(["a", "b", "c"]);
  });

  it("treats a Windows line break as one separator", () => {
    expect(splitTags("a, b\r\nc\td", [",", ...PASTE_SEPARATORS])).toStrictEqual(
      ["a", " b", "c", "d"]
    );
  });

  it("ignores empty separators", () => {
    expect(splitTags("a,b", [""])).toStrictEqual(["a,b"]);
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
