import type { EditorReference } from "@erbium-ui/react/editor/reference";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { Composer } from "#blocks/composer";
import type { ReferencePreviewResolver } from "#blocks/reference-preview";

const viewing: EditorReference = {
  id: "image-1",
  kind: "image",
  label: "Lighthouse",
  scope: "chat",
};

const resolve: ReferencePreviewResolver = (reference) =>
  reference.scope === "chat"
    ? {
        image: { alt: "A lighthouse", src: "https://cdn.test/1.png" },
        status: "ready",
      }
    : undefined;

describe("composer attachments", () => {
  it("shows the host's attached image as a tile that opens and can be removed", async () => {
    render(
      <Composer.Root
        scopeKey="prompt"
        label="Prompt"
        resolve={resolve}
        attached={[viewing]}
        onSubmit={() => {}}
      >
        <Composer.Frame>
          <Composer.Attachments label="Attached" />
          <Composer.Input />
        </Composer.Frame>
      </Composer.Root>
    );

    const strip = await screen.findByRole("group", { name: "Attached" });

    expect(strip.querySelector("img")?.getAttribute("src")).toBe(
      "https://cdn.test/1.png"
    );
    expect(
      screen.getByRole("button", { name: "Open Lighthouse" })
    ).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Remove Lighthouse" }));

    await waitFor(() => {
      expect(screen.queryByRole("group", { name: "Attached" })).toBeNull();
    });
  });
});
