// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { Truncate } from "./index";

describe("Truncate on the server", () => {
  it("renders the whole text, not yet truncated", () => {
    const html = renderToString(
      <Truncate.Root render={<p />}>A very long page title</Truncate.Root>
    );

    expect(html).toBe("<p>A very long page title</p>");
  });
});
