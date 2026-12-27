import { describe, expect, it } from "vite-plus/test";

import { forwardCredentials } from "./forward-credentials";

describe("credential forwarding", () => {
  it("copies only the visitor's credentials", () => {
    const request = forwardCredentials(
      new Request("https://web.internal/api/health"),
      new Headers({ cookie: "session=1", "x-other": "no" })
    );

    expect(request.headers.get("cookie")).toBe("session=1");
    expect(request.headers.has("authorization")).toBeFalsy();
    expect(request.headers.has("x-other")).toBeFalsy();
  });
});
