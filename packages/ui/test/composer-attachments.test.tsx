import type { EditorReference } from "@erbium-ui/react/editor/reference";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { Composer } from "#blocks/composer";
import {
  Lightbox,
  LightboxCompanion,
  LightboxCompanionSlot,
  LightboxGallery,
  LightboxProvider,
  LightboxTrigger,
} from "#blocks/lightbox";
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

  it("disables a tile under the open image, so viewers never stack", async () => {
    // jsdom has no Web Animations, which the lightbox waits on when it opens without a transition.
    Object.assign(Element.prototype, { getAnimations: () => [] });

    render(
      <LightboxProvider>
        <Lightbox>
          <Composer.Root
            scopeKey="prompt"
            label="Prompt"
            resolve={resolve}
            attached={[viewing]}
            onSubmit={() => {}}
          >
            <LightboxTrigger itemId="image-1" aria-label="View lighthouse" />
            <LightboxCompanion>
              <Composer.Frame>
                <Composer.Attachments label="Attached" />
                <Composer.Input />
              </Composer.Frame>
            </LightboxCompanion>
            <LightboxGallery
              label="Images"
              items={[
                {
                  height: 768,
                  id: "image-1",
                  label: "Lighthouse",
                  src: "https://cdn.test/1.png",
                  width: 1024,
                },
              ]}
            >
              <LightboxCompanionSlot />
            </LightboxGallery>
          </Composer.Root>
        </Lightbox>
      </LightboxProvider>
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "View lighthouse" })
    );
    const dialog = await screen.findByRole("dialog", { name: "Images" });

    const strip = await within(dialog).findByRole("group", {
      name: "Attached",
    });

    expect(
      within(strip).getByRole<HTMLButtonElement>("button", {
        name: "Open Lighthouse",
      }).disabled
    ).toBeTruthy();
    expect(
      within(strip).getByRole("button", { name: "Remove Lighthouse" })
    ).toBeDefined();
  });

  it("opens nothing from an uploaded file that has no viewer", async () => {
    render(
      <Composer.Root
        scopeKey="prompt"
        label="Prompt"
        attachments={{
          target: "page",
          upload: async (file) => await Promise.resolve(`remote-${file.name}`),
        }}
        onSubmit={() => {}}
      >
        <Composer.Frame>
          <Composer.Attachments label="Attached" />
          <Composer.Input />
        </Composer.Frame>
      </Composer.Root>
    );
    await screen.findByRole("textbox");

    fireEvent.drop(document.body, {
      dataTransfer: {
        files: [new File(["id3"], "song.mp3", { type: "audio/mpeg" })],
        items: [],
        types: ["Files"],
      },
    });

    const strip = await screen.findByRole("group", { name: "Attached" });

    await waitFor(() => {
      expect(strip.textContent).not.toMatch(/Uploading|Processing/u);
    });
    expect(
      within(strip).getByRole("button", { name: "Remove song.mp3" })
    ).toBeDefined();
    expect(
      within(strip).queryByRole("button", { name: "Open song.mp3" })
    ).toBeNull();
  });
});
