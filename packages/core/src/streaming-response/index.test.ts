// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";

import { isRemoteUrl, isResponsePending } from "./index";

describe(isResponsePending, () => {
  it("waits until there is something to read", () => {
    expect(isResponsePending("submitted", "")).toBeTruthy();
    expect(isResponsePending("streaming", " \n")).toBeTruthy();
    expect(isResponsePending("streaming", "Hi")).toBeFalsy();
    expect(isResponsePending("submitted", "Hi")).toBeFalsy();
    expect(isResponsePending("ready", "")).toBeFalsy();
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
