import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { BlockEditor } from "#blocks/block-editor";

describe("Block Editor", () => {
  // ProseMirror measures the caret when restoring focus. jsdom has no range layout.
  beforeAll(() => {
    Object.defineProperty(Element.prototype, "getAnimations", {
      configurable: true,
      value: () => [],
    });
    Object.defineProperties(Range.prototype, {
      getClientRects: { configurable: true, value: () => [] },
      getBoundingClientRect: { configurable: true, value: () => new DOMRect() },
    });
  });

  afterAll(() => {
    Reflect.deleteProperty(Element.prototype, "getAnimations");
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
    await user.click(await screen.findByRole("button", { name: "Text" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Heading 1" })
    );

    expect(surface.querySelector("h1")?.textContent).toBe("Heading");

    await waitFor(() => {
      expect(document.getSelection()?.toString()).toBe("Heading");
    });
  });

  it("turns a checked task into a heading and restores the checkbox on undo", async () => {
    const user = userEvent.setup();
    render(
      <BlockEditor
        label="Document"
        defaultValue='<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Done</p></li><li data-type="taskItem" data-checked="true"><p>Keep</p></li></ul>'
      />
    );
    const surface = await screen.findByRole("textbox");
    const text = screen.getByText("Done").firstChild;

    if (!text) {
      throw new Error("Missing task text");
    }

    surface.focus();
    document.getSelection()?.setBaseAndExtent(text, 0, text, 4);
    fireEvent(document, new Event("selectionchange"));
    await user.click(await screen.findByRole("button", { name: "To-do list" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Heading 2" })
    );

    expect(surface.querySelector("h2")?.textContent).toBe("Done");
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe(
      "true"
    );

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => {
      expect(
        screen
          .getAllByRole("checkbox")
          .map((box) => box.getAttribute("aria-checked"))
      ).toStrictEqual(["true", "true"]);
    });
  });

  it("changes a code fence language without editing the source and supports undo", async () => {
    const user = userEvent.setup();
    render(
      <BlockEditor
        label="Document"
        defaultValue='<pre><code class="language-ts">const x = 1</code></pre>'
      />
    );
    const surface = await screen.findByRole("textbox");

    await user.click(
      await screen.findByRole("combobox", { name: "Code language, TypeScript" })
    );
    await user.click(await screen.findByRole("option", { name: "JavaScript" }));

    await expect(
      screen.findByRole("combobox", { name: "Code language, JavaScript" })
    ).resolves.toBeDefined();
    expect(surface.querySelector("pre > code")?.textContent).toBe(
      "const x = 1"
    );

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));

    await expect(
      screen.findByRole("combobox", { name: "Code language, TypeScript" })
    ).resolves.toBeDefined();
  });

  it("removes the language picker when a document becomes read-only", async () => {
    const props = {
      label: "Document",
      defaultValue: "<pre><code>hello</code></pre>",
    };

    const { rerender } = render(<BlockEditor {...props} />);

    await screen.findByRole("combobox", { name: /Code language/u });
    rerender(<BlockEditor {...props} readOnly />);
    await waitFor(() => {
      expect(
        screen.queryByRole("combobox", { name: /Code language/u })
      ).toBeNull();
    });
  });

  it("copies only source from read-only code", async () => {
    const user = userEvent.setup();
    render(
      <BlockEditor
        label="Document"
        readOnly
        defaultValue="<pre><code>hello</code></pre>"
      />
    );
    await user.click(await screen.findByRole("button", { name: "Copy code" }));

    await expect(navigator.clipboard.readText()).resolves.toBe("hello");
    expect(
      screen.queryByRole("combobox", { name: /Code language/u })
    ).toBeNull();
  });

  it("hides editing controls on a read-only page", async () => {
    render(<BlockEditor label="Document" readOnly />);
    await screen.findByRole("textbox");

    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("chooses the tone of a callout from its icon", async () => {
    const user = userEvent.setup();
    render(
      <BlockEditor
        label="Document"
        defaultValue="<div data-type='callout'><p>Careful</p></div>"
      />
    );
    await user.click(
      await screen.findByRole("button", { name: "Callout tone, Note" })
    );
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Warning" })
    );
    await screen.findByRole("button", { name: "Callout tone, Warning" });

    expect(screen.getByRole("textbox").textContent).toContain("Careful");
  });

  it("offers table actions only inside a table", async () => {
    const user = userEvent.setup();
    render(
      <BlockEditor
        label="Document"
        defaultValue="<table><tr><td>Cell</td></tr></table><p>After</p>"
      />
    );
    const surface = await screen.findByRole("textbox");
    await user.click(screen.getByRole("button", { name: "Block actions" }));
    const table = await screen.findByRole("menuitem", { name: "Table" });
    table.focus();
    await user.keyboard("{ArrowRight}");
    await user.click(
      await screen.findByRole("menuitem", { name: "Insert row below" })
    );

    expect(surface.querySelectorAll("tr")).toHaveLength(2);
  });
});
