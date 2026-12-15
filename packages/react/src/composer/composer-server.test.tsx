// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { Composer } from "./index";

describe("Composer on the server", () => {
  it("renders a shell without accessing the editor DOM", () => {
    const html = renderToString(
      <Composer.Root
        scopeKey="new"
        label="Prompt"
        onSubmit={({ operationId }) => ({ kind: "accepted", operationId })}
      >
        <Composer.Input />
        <button type="button">Send</button>
      </Composer.Root>
    );

    expect(html).toContain("Send");
  });
});
