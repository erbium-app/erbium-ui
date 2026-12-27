import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useMemo } from "react";
import { describe, expect, it } from "vite-plus/test";

import {
  createLightboxHandle,
  Lightbox,
  LightboxGallery,
  LightboxProvider,
  LightboxTrigger,
  useActiveLightbox,
} from "#blocks/lightbox";

const images = [
  { id: "first", label: "First", width: 1600, height: 1200, src: "a.jpg" },
  { id: "second", label: "Second", width: 1600, height: 1200, src: "b.jpg" },
] as const;

// jsdom has no Web Animations, which the lightbox waits on when it opens without a transition.
Object.assign(Element.prototype, { getAnimations: () => [] });

// Reads the provider from outside the lightbox it names.
const Status = ({
  handle,
}: {
  handle: ReturnType<typeof createLightboxHandle>;
}) => {
  const viewing = useActiveLightbox(handle);

  return (
    <output aria-label="Viewing">
      {viewing ? images[viewing.index]?.label : "nothing"}
    </output>
  );
};

const Surface = () => {
  const gallery = useMemo(() => createLightboxHandle(), []);

  return (
    <>
      <Status handle={gallery} />
      <Lightbox handle={gallery}>
        <LightboxTrigger itemId="second" aria-label="Open second" />
        <LightboxGallery items={images} label="Images" />
      </Lightbox>
      <Lightbox>
        <LightboxTrigger itemId="other" aria-label="Open other" />
        <LightboxGallery
          items={[{ ...images[0], id: "other" }]}
          label="Other"
        />
      </Lightbox>
    </>
  );
};

describe("lightbox provider", () => {
  it("tells parts outside the lightbox which item is in view, until it closes", async () => {
    render(
      <LightboxProvider>
        <Surface />
      </LightboxProvider>
    );

    const status = screen.getByRole("status", { name: "Viewing" });

    expect(status.textContent).toBe("nothing");

    fireEvent.click(screen.getByRole("button", { name: "Open second" }));
    const dialog = await screen.findByRole("dialog", { name: "Images" });

    await waitFor(() => {
      expect(status.textContent).toBe("Second");
    });

    const caption = dialog.querySelector('[data-slot="lightbox-caption"]');

    expect(caption?.textContent).toBe("Second");
    expect(caption?.getAttribute("aria-live")).toBe("polite");

    fireEvent.keyDown(dialog, { key: "Escape" });

    await waitFor(() => {
      expect(status.textContent).toBe("nothing");
    });
  });

  it("disables every other lightbox's triggers while one is in view", async () => {
    render(
      <LightboxProvider>
        <Surface />
      </LightboxProvider>
    );

    const own = screen.getByRole<HTMLButtonElement>("button", {
      name: "Open second",
    });

    const other = screen.getByRole<HTMLButtonElement>("button", {
      name: "Open other",
    });

    fireEvent.click(own);
    const dialog = await screen.findByRole("dialog", { name: "Images" });

    await waitFor(() => {
      expect(other.disabled).toBeTruthy();
    });

    expect(own.disabled).toBeFalsy();

    fireEvent.keyDown(dialog, { key: "Escape" });

    await waitFor(() => {
      expect(other.disabled).toBeFalsy();
    });
  });
});
