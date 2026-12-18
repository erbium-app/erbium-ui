import { createUploadStore } from "@erbium-ui/react/upload";
import { act, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import { UploadAttachment } from "#blocks/dropzone";

interface Pending {
  resolve: (key: string) => void;
  reject: (error: Error) => void;
}

/** A store whose uploads settle when the test says so, newest attempt last. */
const setup = () => {
  const pending: Pending[] = [];

  const store = createUploadStore<string>({
    upload: async () =>
      // oxlint-disable-next-line promise/avoid-new -- the test settles each attempt by hand; ES2023 has no Promise.withResolvers.
      await new Promise<string>((resolve, reject) => {
        pending.push({ reject, resolve });
      }),
  });

  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:preview");

  return { pending, store };
};

// The attachment names the trigger it renders.
const OpenButton = (props: ComponentProps<"button">) => (
  <button type="button" {...props} />
);

const image = new File(["x"], "desk.jpg", { type: "image/jpeg" });
const pdf = new File(["x"], "report.pdf", { type: "application/pdf" });

const attachmentOf = (container: HTMLElement) =>
  container.querySelector<HTMLElement>("[data-slot=attachment]");

describe(UploadAttachment, () => {
  it("keeps an image tile a tile when its upload fails, with Retry over it", async () => {
    const { pending, store } = setup();
    const [id = ""] = store.add([image]);

    const { container } = render(
      <UploadAttachment store={store} id={id} imageLayout="tile" />
    );

    expect(attachmentOf(container)?.dataset.state).toBe("uploading");
    expect(
      container.querySelector("[data-slot=attachment-content]")
    ).toBeNull();

    await act(async () => {
      pending.at(-1)?.reject(new Error("Network"));
      await Promise.resolve();
    });

    expect(attachmentOf(container)?.dataset.state).toBe("error");
    expect(
      container.querySelector("[data-slot=attachment-content]")
    ).toBeNull();
    expect(screen.getByRole("button", { name: "Retry desk.jpg" })).toBeTruthy();
  });

  it("shows a file as a card with its name and status", () => {
    const { store } = setup();
    const [id = ""] = store.add([pdf]);

    const { container } = render(
      <UploadAttachment store={store} id={id} imageLayout="tile" />
    );

    // The name is split where it would be cut, so the extension stays in view.
    expect(
      container.querySelector("[data-slot=attachment-title]")?.textContent
    ).toBe("report.pdf");
    expect(screen.getByText("Uploading · 0%")).toBeTruthy();
  });

  it("opens only once the upload is done", async () => {
    const { pending, store } = setup();
    const [id = ""] = store.add([image]);

    render(
      <UploadAttachment
        store={store}
        id={id}
        imageLayout="tile"
        trigger={<OpenButton />}
      />
    );

    expect(screen.queryByRole("button", { name: "Open desk.jpg" })).toBeNull();

    await act(async () => {
      pending.at(-1)?.resolve("key");
      await Promise.resolve();
    });

    expect(screen.getByRole("button", { name: "Open desk.jpg" })).toBeTruthy();
  });
});
