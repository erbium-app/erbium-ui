// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";

import { isRemoteUrl, isResponsePending } from "./index";

describe(isResponsePending, () => {
  it("waits until there is something to read", () => {
    expect(isResponsePending({ type: "busy" }, "")).toBeTruthy();
    expect(isResponsePending({ type: "busy" }, " \n")).toBeTruthy();
    expect(isResponsePending({ type: "busy" }, "Hi")).toBeFalsy();
    expect(isResponsePending({ type: "idle" }, "")).toBeFalsy();
    expect(
      isResponsePending(
        { attempt: 1, message: "Retrying", next: 1000, type: "retry" },
        ""
      )
    ).toBeTruthy();
  });
});

describe(isRemoteUrl, () => {
  it.each([
    "https://example.com/a.png",
    "HTTP://example.com/a.png",
    "//example.com/a.png",
    "/\\example.com/a.png",
    "\\\\example.com/a.png",
    " https://example.com/a.png",
    "ht\ntps://example.com/a.png",
    "https:example.com/a.png",
    "https:/example.com/a.png",
    "http:example.com/a.png",
    "http:/example.com/a.png",
  ])("is true for %j", (url) => {
    expect(isRemoteUrl(url)).toBeTruthy();
  });

  it.each(["/a.png", "mailto:a@example.com"])("is false for %j", (url) => {
    expect(isRemoteUrl(url)).toBeFalsy();
  });
});
