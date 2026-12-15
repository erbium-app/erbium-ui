// @vitest-environment node
import { Composer } from "@erbium/ui/blocks/composer";
import { renderToString } from "react-dom/server";
import { describe, it, expect } from "vite-plus/test";

describe("Composer on the server", () => {
  it("renders an upload-enabled composer before hydration", () => {
    const html = renderToString(
      <Composer.Root
        scopeKey="new"
        label="Prompt"
        attachments={{
          upload: async (file) => await Promise.resolve(file.name),
          target: "page",
        }}
        onSubmit={() => {}}
      >
        <Composer.Frame>
          <Composer.Beam />
          <Composer.Status />
          <Composer.Attachments />
          <Composer.Input />
          <Composer.Suggestions />
          <Composer.Toolbar>
            <Composer.Attach />
            <Composer.Submit />
          </Composer.Toolbar>
          <Composer.DropOverlay />
        </Composer.Frame>
        <Composer.FileErrors />
        <Composer.Error />
      </Composer.Root>
    );

    expect(html).toContain("Attach");
  });
});
