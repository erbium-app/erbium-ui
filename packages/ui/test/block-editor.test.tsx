import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vite-plus/test";

import { BlockEditor } from "#blocks/block-editor";

describe("Block Editor", () => {
  it("runs block actions from the keyboard and tracks history", async () => {
    const user = userEvent.setup();
    render(<BlockEditor label="Document" defaultValue="<p>Draft</p>" />);
    const surface = await screen.findByRole("textbox");
    const undo = screen.getByRole("button", { name: "Undo" });
    const redo = screen.getByRole("button", { name: "Redo" });

    expect(undo.hasAttribute("aria-pressed")).toBeFalsy();
    await user.click(screen.getByRole("button", { name: "Block actions" }));

    const duplicate = await screen.findByRole("menuitem", {
      name: "Duplicate",
    });

    duplicate.focus();
    await user.keyboard("{Enter}");
    await waitFor(() => {
      expect(surface.textContent).toBe("DraftDraft");
    });
    fireEvent.click(undo);
    expect(surface.textContent).toBe("Draft");
    fireEvent.click(redo);
    expect(surface.textContent).toBe("DraftDraft");
  });

  it("offers a keyboard insertion menu without creating a temporary block", async () => {
    const user = userEvent.setup();
    render(<BlockEditor label="Document" defaultValue="<h1>Title</h1>" />);
    const surface = await screen.findByRole("textbox");

    await user.click(screen.getByRole("button", { name: "Block actions" }));

    const trigger = await screen.findByRole("menuitem", {
      name: "Insert block",
    });

    trigger.focus();
    await user.keyboard("{ArrowRight}");
    const quote = await screen.findByRole("menuitem", { name: "Quote" });
    expect(surface.childElementCount).toBe(1);
    await user.click(quote);
    expect(surface.querySelector("h1")?.textContent).toBe("Title");
    expect(surface.querySelector("blockquote p")).not.toBeNull();
  });

  it("hides editing controls on a read-only page", async () => {
    render(<BlockEditor label="Document" readOnly />);
    await screen.findByRole("textbox");
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
