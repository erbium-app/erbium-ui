// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";

import { cloudflareLoader } from "./core";

describe(cloudflareLoader, () => {
  const loader = cloudflareLoader({ zone: "https://img.example.com" });
  const prefix = "https://img.example.com/cdn-cgi/image/format=auto,width=640/";

  it.each([
    ["/a.jpg", "a.jpg"],
    ["https://cdn.other.com/a.jpg", "https://cdn.other.com/a.jpg"],
    ["//cdn.other.com/a.jpg", "https://cdn.other.com/a.jpg"],
  ])("sends %j as %j", (src, source) => {
    expect(loader({ src, width: 640 })).toBe(`${prefix}${source}`);
  });
});
