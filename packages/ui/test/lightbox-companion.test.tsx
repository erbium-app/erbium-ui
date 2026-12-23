import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createContext, use, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vite-plus/test";

import {
  Lightbox,
  LightboxCompanion,
  LightboxCompanionSlot,
  LightboxGallery,
  LightboxTrigger,
} from "#blocks/lightbox";

const images = [
  { id: "first", label: "First", width: 1600, height: 1200, src: "a.jpg" },
];

// The draft lives above the companion, as a composer's lives in its root, so the move keeps it.
const DraftContext = createContext<readonly [string, (value: string) => void]>([
  "",
  () => {
    // Replaced by the provider.
  },
]);

const DraftRoot = ({ children }: { children: ReactNode }) => {
  const [value, setValue] = useState("");
  const draft = useMemo(() => [value, setValue] as const, [value]);

  return <DraftContext value={draft}>{children}</DraftContext>;
};

const Draft = () => {
  const [value, setValue] = use(DraftContext);

  return (
    <input
      aria-label="Draft"
      value={value}
      onChange={(event) => {
        setValue(event.target.value);
      }}
      // Stands in for an open menu, which handles Escape before the lightbox sees it.
      onKeyDown={(event) => {
        if (event.key === "Escape" && value === "/") {
          event.preventDefault();
        }
      }}
    />
  );
};

// jsdom has no Web Animations, which the lightbox waits on when it opens without a transition.
Object.assign(Element.prototype, { getAnimations: () => [] });

const setup = () =>
  render(
    <DraftRoot>
      <Lightbox>
        <LightboxTrigger itemId="first" aria-label="Open first" />
        <LightboxCompanion data-testid="dock">
          <Draft />
        </LightboxCompanion>
        <LightboxGallery items={images} label="Images">
          <LightboxCompanionSlot />
        </LightboxGallery>
      </Lightbox>
    </DraftRoot>
  );

describe("lightbox companion", () => {
  it("moves its children under the open image, keeping their state, and back", async () => {
    setup();
    fireEvent.change(screen.getByRole("textbox", { name: "Draft" }), {
      target: { value: "Bluer sky" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Open first" }));
    const dialog = await screen.findByRole("dialog", { name: "Images" });

    await waitFor(() => {
      expect(
        dialog.querySelector("[data-slot=lightbox-companion-slot] input")
      ).not.toBeNull();
    });

    expect(screen.getByTestId("dock").querySelector("input")).toBeNull();

    const draft = dialog.querySelector<HTMLInputElement>(
      "[data-slot=lightbox-companion-slot] input"
    );

    expect(draft?.value).toBe("Bluer sky");

    // Only the place holding the children carries the name the transition morphs.
    expect(document.querySelectorAll("[data-lightbox-companion]")).toHaveLength(
      1
    );
  });

  it("closes the lightbox on Escape inside its children, unless they handle it", async () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Open first" }));
    await screen.findByRole("dialog", { name: "Images" });

    const draft = await screen.findByRole("textbox", {
      hidden: true,
      name: "Draft",
    });

    fireEvent.change(draft, { target: { value: "/" } });
    fireEvent.keyDown(draft, { key: "Escape" });

    expect(screen.getByRole("dialog", { name: "Images" })).not.toBeNull();

    fireEvent.change(draft, { target: { value: "" } });
    fireEvent.keyDown(draft, { key: "Escape" });

    await waitFor(() => {
      expect(screen.getByTestId("dock").querySelector("input")).not.toBeNull();
    });
  });

  it("lets the footer shrink back as what it holds gets shorter", async () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Open first" }));
    const dialog = await screen.findByRole("dialog", { name: "Images" });

    // The slides clear the footer's measured height. Were the footer's own floor that height,
    // it could grow with a taller composer but never shrink back.
    const footer = dialog.querySelector("[data-slot=lightbox-footer]");

    expect(footer?.className).toContain("min-h-(--lb-footer-min)");
    expect(footer?.className).not.toContain("--lb-inset-bottom");
  });
});
