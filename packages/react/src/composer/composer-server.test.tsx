// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vite-plus/test";

import { Composer } from "./index";

describe("Composer on the server", () => {
  it("renders a shell without accessing the editor DOM", () => {
    const html = renderToString(
      <Composer.Root scopeKey="new" label="Prompt" onSubmit={() => {}}>
        <Composer.Input />
        <button type="button">Send</button>
      </Composer.Root>
    );

    expect(html).toContain("Send");
  });

  it("never reads a stored draft while rendering", () => {
    const restoreDraft = vi.fn<() => null>(() => null);

    renderToString(
      <Composer.Root
        scopeKey="new"
        label="Prompt"
        restoreDraft={restoreDraft}
        onSubmit={() => {}}
      >
        <Composer.Input />
      </Composer.Root>
    );

    expect(restoreDraft).not.toHaveBeenCalled();
  });
});
