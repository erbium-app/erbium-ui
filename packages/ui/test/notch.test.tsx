import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { Attachment, AttachmentRemove } from "#components/attachment";
import { toast, Toaster } from "#components/toast";

/** The notch is drawn only when the badge is a direct child of its surface. */
const surfaceOf = (badge: HTMLElement) => {
  expect(badge.dataset.notch).toBe("badge");
  expect(badge.parentElement?.dataset.notch).toBe("surface");

  return badge.parentElement?.dataset.slot;
};

describe("notched close buttons", () => {
  it("notches an attachment around its remove button", () => {
    render(
      <Attachment>
        <AttachmentRemove aria-label="Remove report.pdf" />
      </Attachment>
    );

    expect(
      surfaceOf(screen.getByRole("button", { name: "Remove report.pdf" }))
    ).toBe("attachment");
  });

  it("notches toasts and holds back the close button of those behind the front one", () => {
    render(<Toaster />);

    act(() => {
      toast.add({ timeout: 0, title: "First" });
      toast.add({ timeout: 0, title: "Second" });
    });

    // Base UI hides the close button from assistive technology until the stack opens.
    const badges = screen.getAllByLabelText("Close toast");

    expect(badges.map(surfaceOf)).toStrictEqual(["toast", "toast"]);
    expect(
      badges.map((badge) => badge.parentElement?.dataset.buried)
    ).toStrictEqual([undefined, ""]);
  });
});
