import type { EditorReference } from "@erbium-ui/react/editor/reference";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Composer } from "#blocks/composer";
import {
  Lightbox,
  LightboxCompanion,
  LightboxCompanionSlot,
  LightboxGallery,
  LightboxProvider,
  LightboxTrigger,
} from "#blocks/lightbox";
import type {
  ReferencePreviewResolver,
  ReferenceViewers,
} from "#blocks/reference-preview";

const viewing: EditorReference = {
  id: "image-1",
  kind: "image",
  label: "Lighthouse",
  scope: "chat",
};

const harbor: EditorReference = { ...viewing, id: "image-2", label: "Harbor" };

const resolve: ReferencePreviewResolver = (reference) =>
  reference.scope === "chat"
    ? {
        image: { alt: "A lighthouse", src: "https://cdn.test/1.png" },
        status: "ready",
      }
    : undefined;

// jsdom has no Web Animations, which the lightbox waits on when it opens without a transition.
Object.assign(Element.prototype, { getAnimations: () => [] });

const drop = (file: File) =>
  fireEvent.drop(document.body, {
    dataTransfer: { files: [file], items: [], types: ["Files"] },
  });

const song = () => new File(["id3"], "song.mp3", { type: "audio/mpeg" });

const Draft = ({
  upload,
  viewers,
}: {
  upload: (file: File) => Promise<string>;
  viewers?: ReferenceViewers;
}) => (
  <Composer.Root
    viewers={viewers}
    scopeKey="prompt"
    label="Prompt"
    attachments={{ target: "page", upload }}
    onSubmit={() => {}}
  >
    <Composer.Frame>
      <Composer.Input />
    </Composer.Frame>
  </Composer.Root>
);

describe("composer attachments", () => {
  it("shows the image the host attaches as a reference in the draft that opens it", async () => {
    render(
      <Composer.Root
        scopeKey="prompt"
        label="Prompt"
        resolve={resolve}
        attached={[viewing]}
        onSubmit={() => {}}
      >
        <Composer.Frame>
          <Composer.Input />
        </Composer.Frame>
      </Composer.Root>
    );

    const input = await screen.findByRole("textbox", { name: "Prompt" });

    const chip = await within(input).findByRole("button", {
      name: "Lighthouse",
    });

    expect(input.textContent).toBe("Lighthouse ");

    fireEvent.click(chip);

    await expect(
      screen.findByRole("dialog", { name: "Referenced images" })
    ).resolves.toBeDefined();
  });

  it("disables a reference under the open image and offers the others under @", async () => {
    render(
      <LightboxProvider>
        <Lightbox>
          <Composer.Root
            scopeKey="prompt"
            label="Prompt"
            resolve={resolve}
            context={[viewing, harbor]}
            attached={[viewing]}
            onSubmit={() => {}}
          >
            <LightboxTrigger itemId="image-1" aria-label="View lighthouse" />
            <LightboxCompanion>
              <Composer.Frame>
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
    const input = await within(dialog).findByRole("textbox");

    await waitFor(() => {
      expect(
        within(input).getByRole<HTMLButtonElement>("button", {
          name: "Lighthouse",
        }).disabled
      ).toBeTruthy();
    });

    // The menu opens in the lightbox the composer moved into, not behind it.
    fireEvent.paste(input, {
      clipboardData: {
        files: [],
        getData: (type: string) => (type === "text/plain" ? "@" : ""),
        types: ["text/plain"],
      },
    });

    await expect(
      within(dialog).findByRole("option", { name: /Harbor/u })
    ).resolves.toBeDefined();
  });

  it("puts an upload in the draft, with the beam while it uploads", async () => {
    let finish!: (url: string) => void;

    // oxlint-disable-next-line promise/avoid-new -- the test settles the upload by hand; ES2023 has no Promise.withResolvers.
    const promise = new Promise<string>((_resolve) => {
      finish = _resolve;
    });

    render(<Draft upload={async () => await promise} />);
    const input = await screen.findByRole("textbox");

    drop(song());

    const chip = await within(input).findByText("song.mp3");
    const reference = chip.closest<HTMLElement>("[data-not-typeset]");

    expect(reference?.dataset.state).toBe("loading");
    expect(reference?.querySelector("[data-slot=border-beam]")).not.toBeNull();

    finish("remote-song.mp3");

    await waitFor(() => {
      expect(reference?.dataset.state).toBe("ready");
    });
  });

  it("opens nothing from an uploaded file that has no viewer", async () => {
    render(
      <Draft
        upload={async (file) => await Promise.resolve(`remote-${file.name}`)}
      />
    );
    const input = await screen.findByRole("textbox");

    drop(song());

    const chip = await within(input).findByRole("button", {
      name: "song.mp3",
    });

    fireEvent.click(chip);

    await expect(
      screen.findByRole("dialog", {}, { timeout: 100 })
    ).rejects.toThrow(/Unable to find role="dialog"/u);
  });

  it("shows the text of a file on hover and takes it out with its remove button", async () => {
    render(<Draft upload={async (file) => await Promise.resolve(file.name)} />);
    const input = await screen.findByRole("textbox");

    drop(new File(["First line\nSecond"], "notes.txt", { type: "text/plain" }));

    const chip = await within(input).findByRole("button", {
      name: "notes.txt",
    });

    const remove = within(input).getByRole("button", { name: "Remove" });

    // Two controls side by side: a button cannot hold another.
    expect(chip.contains(remove)).toBeFalsy();
    expect(remove.dataset.visibility).toBe("hover");

    act(() => {
      chip.focus();
    });
    await waitFor(
      () => {
        expect(
          document.querySelector("[data-slot=reference-preview-hover]")
            ?.textContent
        ).toContain("First line\nSecond");
      },
      { timeout: 2000 }
    );

    expect(
      document.querySelector(
        "[data-slot=reference-preview-hover] [data-slot=scroll-area-viewport]"
      )?.textContent
    ).toBe("First line\nSecond");

    fireEvent.click(remove);

    expect(within(input).queryByText("notes.txt")).toBeNull();
  });

  it("shows a file's text while it uploads and after it fails, in the same card", async () => {
    let fail!: (error: Error) => void;

    // oxlint-disable-next-line promise/avoid-new -- the test settles the upload by hand; ES2023 has no Promise.withResolvers.
    const pending = new Promise<string>((_resolve, reject) => {
      fail = reject;
    });

    render(<Draft upload={async () => await pending} />);
    const input = await screen.findByRole("textbox");

    drop(new File(["Pasted words"], "notes.txt", { type: "text/plain" }));

    const chip = await within(input).findByRole("button", {
      name: /^notes\.txt, /u,
    });

    act(() => {
      chip.focus();
    });

    const card = await waitFor(
      () => {
        const found = document.querySelector(
          "[data-slot=reference-preview-hover]"
        );

        if (found?.textContent?.includes("Pasted words") !== true) {
          throw new Error("The quick look has not shown the text");
        }

        return found;
      },
      { timeout: 2000 }
    );

    expect(card.textContent).toMatch(/notes\.txt(?:Uploading|Loading)/u);

    fail(new Error("offline"));

    await within(input).findByRole("button", { name: "Retry notes.txt" });

    // The chip and its open card stay; only the status changes.
    expect(chip.isConnected).toBeTruthy();
    expect(card.isConnected).toBeTruthy();
    expect(card.textContent).toBe("Pasted wordsnotes.txtCouldn’t upload");
  });

  it("names a file without a viewer in a tooltip, through its upload", async () => {
    let finish!: (url: string) => void;

    // oxlint-disable-next-line promise/avoid-new -- the test settles the upload by hand; ES2023 has no Promise.withResolvers.
    const pending = new Promise<string>((_resolve) => {
      finish = _resolve;
    });

    render(<Draft upload={async () => await pending} />);
    const input = await screen.findByRole("textbox");

    drop(new File(["PK"], "novel.epub", { type: "application/epub+zip" }));

    const chip = await within(input).findByRole("button", {
      name: /^novel\.epub, /u,
    });

    expect(chip.textContent).toBe("novel.epub");
    expect(chip.dataset.slot).toBe("chip-trigger");

    act(() => {
      chip.focus();
    });

    const tooltip = await waitFor(
      () => {
        const found = document.querySelector("[data-slot=tooltip-content]");

        if (found === null) {
          throw new Error("The tooltip has not opened");
        }

        return found;
      },
      { timeout: 2000 }
    );

    expect(tooltip.textContent).toMatch(/^novel\.epub(?:Uploading|Loading)/u);

    finish("remote");

    await waitFor(() => {
      expect(tooltip.textContent).toBe("novel.epub");
    });

    // The card opens after 600 ms, so by now it would have.
    await expect(
      waitFor(
        () => {
          expect(
            document.querySelector("[data-slot=reference-preview-hover]")
          ).not.toBeNull();
        },
        { timeout: 900 }
      )
    ).rejects.toThrow(/null/u);
    expect(chip.isConnected).toBeTruthy();
  });

  it("shows a file in the host's viewer on hover and on click", async () => {
    const createObjectURL = vi.fn<(file: File) => string>(() => "blob:report");
    Object.assign(URL, { createObjectURL, revokeObjectURL: () => {} });

    render(
      <Draft
        upload={async (file) => await Promise.resolve(file.name)}
        viewers={{
          "application/pdf": ({ file, reference, view }) => (
            <p>
              {reference.label} from {file.src} in {view}
            </p>
          ),
        }}
      />
    );
    const input = await screen.findByRole("textbox");

    drop(new File(["%PDF"], "report.pdf", { type: "application/pdf" }));

    const chip = await within(input).findByRole("button", {
      name: "report.pdf",
    });

    expect(createObjectURL).not.toHaveBeenCalled();

    act(() => {
      chip.focus();
    });
    await waitFor(
      () => {
        expect(
          document.querySelector("[data-slot=reference-preview-hover]")
            ?.textContent
        ).toContain("report.pdf from blob:report in preview");
      },
      { timeout: 2000 }
    );

    fireEvent.click(chip);

    const dialog = await screen.findByRole("dialog", {
      name: "Referenced files",
    });

    expect(dialog.textContent).toContain("report.pdf from blob:report in full");
  });

  it("offers Retry on a failed upload and tries it again", async () => {
    let attempts = 0;

    render(
      <Draft
        upload={async (file) => {
          attempts += 1;

          if (attempts === 1) {
            throw new Error("offline");
          }

          return await Promise.resolve(`remote-${file.name}`);
        }}
      />
    );
    const input = await screen.findByRole("textbox");

    drop(song());

    fireEvent.click(
      await within(input).findByRole("button", { name: "Retry song.mp3" })
    );

    await within(input).findByRole("button", { name: "song.mp3" });

    expect(attempts).toBe(2);
  });
});
