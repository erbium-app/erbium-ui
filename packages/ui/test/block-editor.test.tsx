import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { BlockEditor } from "#blocks/block-editor";

describe("Block Editor", () => {
  // ProseMirror measures the caret when restoring focus. jsdom has no range layout.
  beforeAll(() => {
    Object.defineProperties(Range.prototype, {
      getClientRects: { configurable: true, value: () => [] },
      getBoundingClientRect: { configurable: true, value: () => new DOMRect() },
    });
  });

  afterAll(() => {
    Reflect.deleteProperty(Range.prototype, "getClientRects");
    Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
  });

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

  it("converts the current block without replacing marked text", async () => {
    const user = userEvent.setup();
    render(
      <BlockEditor
        label="Document"
        defaultValue="<p><strong>Title</strong></p>"
      />
    );
    const surface = await screen.findByRole("textbox");

    await user.click(screen.getByRole("button", { name: "Block actions" }));
    const trigger = await screen.findByRole("menuitem", { name: "Turn into" });
    trigger.focus();
    await user.keyboard("{ArrowRight}");
    await user.click(
      await screen.findByRole("menuitem", { name: "Heading 2" })
    );
    expect(surface.querySelector("h2 strong")?.textContent).toBe("Title");
  });

  it("converts from the floating toolbar while keeping the selection", async () => {
    const user = userEvent.setup();
    render(<BlockEditor label="Document" defaultValue="<p>Heading</p>" />);
    const surface = await screen.findByRole("textbox");
    const text = screen.getByText("Heading").firstChild;

    if (!text) {
      throw new Error("Missing paragraph text");
    }

    surface.focus();
    document.getSelection()?.setBaseAndExtent(text, 0, text, 7);
    fireEvent(document, new Event("selectionchange"));
    await user.click(await screen.findByRole("button", { name: "Turn into" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Heading 1" })
    );
    expect(surface.querySelector("h1")?.textContent).toBe("Heading");
    await waitFor(() => {
      expect(document.getSelection()?.toString()).toBe("Heading");
    });
  });

  it("hides editing controls on a read-only page", async () => {
    render(<BlockEditor label="Document" readOnly />);
    await screen.findByRole("textbox");
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
